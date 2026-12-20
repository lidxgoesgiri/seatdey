// Scroll-linked progress (0–1) for one element. GSAP and ScrollTrigger load on demand inside an effect, never with the
// page, so SSR, no-JS, reduced motion and a failed download all keep progress at 1: the final, complete state.
import { useLayoutEffect, useState, type RefObject } from "react";

type Gsap = typeof import("gsap").gsap;
type ScrollTriggerStatic = typeof import("gsap/ScrollTrigger").ScrollTrigger;

/** Clamps to 0–1; anything that is not a number reads as 0. */
export const clamp01 = (value: number) => (value > 0 ? (value < 1 ? value : 1) : 0);
/** Linear interpolation; `t` is clamped, so the result never overshoots `from` or `to`. */
export const lerp = (from: number, to: number, t: number) => from + (to - from) * clamp01(t);
export const easeOutCubic = (t: number) => 1 - (1 - clamp01(t)) ** 3;
/** Where `p` sits inside [from, to]: 0 before, 1 after. Staggers one scrub across several pieces. */
export const rangeProgress = (p: number, from: number, to: number) =>
  to > from ? clamp01((p - from) / (to - from)) : p >= to ? 1 : 0;

export type ScrollProgressOptions = {
  /** ScrollTrigger positions of the scrub range when the element is not pinned. */
  start?: string;
  end?: string;
  /** Seconds the progress takes to catch up with the scrollbar; `true` follows it directly. */
  scrub?: number | boolean;
  /** Pin the element where `PINNABLE` matches while progress runs 0 → 1 over `pinLength` of scrolling; elsewhere it stays 1. */
  pin?: boolean;
  /** Scroll distance of the pin, as a share of the viewport height ("140%") or in px ("600"). */
  pinLength?: string;
};

const REDUCE = "(prefers-reduced-motion: reduce)";
/** Where a section may pin: a desktop with a fine pointer, and tall enough that the pinned section isn't cut off. */
export const PINNABLE = "(min-width: 1024px) and (min-height: 700px) and (pointer: fine) and (prefers-reduced-motion: no-preference)";
// Every combination matches one key, so gsap.matchMedia always runs the setup and re-runs it when one flips.
const MEDIA = {
  pinnable: PINNABLE,
  motion: "(prefers-reduced-motion: no-preference)",
  reduce: REDUCE,
};

let loading: Promise<{ gsap: Gsap; ScrollTrigger: ScrollTriggerStatic }> | undefined;
let scrollTrigger: ScrollTriggerStatic | undefined;
let refreshTimer = 0;
let alignHash = false;

// Pinned sections stop just under the sticky site header, whatever its height.
const pinStart = () => `top top+=${document.querySelector("header")?.offsetHeight ?? 0}`;

function loadScrollTrigger() {
  return (loading ??= Promise.all([import("gsap"), import("gsap/ScrollTrigger")])
    .then(([{ gsap }, { ScrollTrigger }]) => {
      gsap.registerPlugin(ScrollTrigger);
      watchPage(ScrollTrigger);
      return { gsap, ScrollTrigger };
    })
    .catch((error: unknown) => {
      loading = undefined;
      throw error;
    }));
}

// A burst of new triggers or height changes costs one re-measure. Sorting first lets pins above push later triggers down.
function refreshSoon() {
  refreshTimer ||= window.setTimeout(() => {
    refreshTimer = 0;
    scrollTrigger?.sort();
    scrollTrigger?.refresh();
  }, 120);
}

// Where this tab last left a page (pagehide), per address without its #hash.
const scrollKey = (url: string) => `seatdey.scroll ${url.split("#")[0]}`;

// A reload (or a Back that reloads) restores the old position before the pins add their spacing above it, so the
// reader would land up to two screens early. Returns where they left this document's own page, where pins apply.
export function savedScroll(): number | undefined {
  const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  if (!navigation || !["reload", "back_forward"].includes(navigation.type) || scrollKey(navigation.name) !== scrollKey(location.href)) return undefined;
  if (!window.matchMedia(PINNABLE).matches) return undefined;
  try {
    return Number(sessionStorage.getItem(scrollKey(location.href))) || undefined;
  } catch {
    return undefined;
  }
}

// Runs once per page load: re-measures after web fonts and whenever the page grows or shrinks (late content, accordions).
function watchPage(ScrollTrigger: ScrollTriggerStatic) {
  scrollTrigger = ScrollTrigger;
  let height = document.body.offsetHeight;
  let restoreTo = savedScroll();
  window.addEventListener("pagehide", () => {
    try {
      sessionStorage.setItem(scrollKey(location.href), String(Math.round(window.scrollY)));
    } catch {
      // Storage is blocked: a reload lands where the browser puts it.
    }
  });
  ScrollTrigger.addEventListener("refresh", () => {
    // Pin spacers change the height during a refresh; remembering it keeps the observer below from looping.
    height = document.body.offsetHeight;
    // The first refresh has every pin's spacing in place: put a reloaded page back where the reader left it.
    if (restoreTo !== undefined) {
      window.scrollTo(0, restoreTo);
      restoreTo = undefined;
      alignHash = false;
      ScrollTrigger.update();
      return;
    }
    // The browser jumped to #hash before pins added their spacing above it; land on the target again.
    if (!alignHash) return;
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ block: "start" });
    ScrollTrigger.update();
  });
  new ResizeObserver(() => {
    if (Math.abs(document.body.offsetHeight - height) > 1) refreshSoon();
  }).observe(document.body);
  void document.fonts?.ready.then(refreshSoon);
  // Once the reader scrolls, clicks or types, the page is theirs: stop re-aligning to the hash or the old position.
  const stopAligning = () => {
    alignHash = false;
    restoreTo = undefined;
  };
  for (const type of ["wheel", "touchstart", "keydown", "pointerdown"]) {
    window.addEventListener(type, stopAligning, { capture: true, passive: true });
  }
}

/**
 * Scroll progress of `ref`'s element: 0 when its top reaches `start`, 1 at `end` (or across the pin on desktop).
 * Returns 1 during SSR, before GSAP loads, under reduced motion, for a `pin` section where it can't pin, and for
 * content already on screen when it mounts.
 */
export function useScrollProgress(
  ref: RefObject<HTMLElement | null>,
  { start = "top 85%", end = "top 35%", scrub = 0.5, pin = false, pinLength = "140%" }: ScrollProgressOptions = {},
): number {
  const [progress, setProgress] = useState(1);

  // A layout effect, so its cleanup un-pins before React removes the element: React never meets GSAP's pin-spacer.
  useLayoutEffect(() => {
    const element = ref.current;
    // Reduced motion never downloads GSAP; the content just stays final.
    if (!element || window.matchMedia(REDUCE).matches) return;
    let cancelled = false;
    let settled = false;
    let runs = 0;
    let frame = 0;
    let latest = 1;
    let media: ReturnType<Gsap["matchMedia"]> | undefined;

    // At most one state update per frame, rounded so sub-pixel scroll jitter does not re-render.
    const push = (value: number) => {
      latest = Math.round(clamp01(value) * 1000) / 1000;
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        setProgress(latest);
      });
    };

    loadScrollTrigger()
      .then(({ gsap }) => {
        if (cancelled) return;
        media = gsap.matchMedia();
        media.add(MEDIA, (context) => {
          runs += 1;
          const { pinnable = false, reduce = false } = context.conditions ?? {};
          // A pin-only section has nothing to scrub where it can't pin, so it stays final there; and it pins again once
          // the window is pinnable, even if a run without the pin had settled it.
          if (reduce || (pin ? !pinnable : settled)) {
            push(1);
            return;
          }
          const pinned = pin && pinnable;
          const state = { value: 0 };
          // A tween on a plain object gives `scrub` its smoothing; a bare ScrollTrigger would report raw scroll.
          const tween = gsap.to(state, {
            value: 1,
            ease: "none",
            onUpdate: () => push(state.value),
            scrollTrigger: {
              trigger: element,
              start: pinned ? pinStart : start,
              end: pinned ? `+=${pinLength}` : end,
              scrub,
              pin: pinned,
              // Explicit, because ScrollTrigger drops pin spacing when the parent is a flex container.
              pinSpacing: true,
              // A refresh (resize, fonts, a jump) moves the tween without firing onUpdate; report where it landed.
              onRefresh: () => push(state.value),
            },
          });
          const trigger = tween.scrollTrigger;
          // Content already on screen when it mounts keeps its final state; only content still below scrubs in.
          if (!pinned && (!trigger || trigger.progress > 0)) {
            settled = true;
            tween.kill();
            push(1);
            return;
          }
          push(trigger?.progress ?? 1);
          // Only on mount: a later re-run (window resized past 1024px) must not pull the reader back to the hash.
          if (pinned && runs === 1 && window.location.hash) alignHash = true;
          refreshSoon();
        });
      })
      .catch(() => {
        // GSAP did not load (offline, blocked): the content keeps its final state.
      });

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      media?.revert();
    };
  }, [ref, start, end, scrub, pin, pinLength]);

  return progress;
}
