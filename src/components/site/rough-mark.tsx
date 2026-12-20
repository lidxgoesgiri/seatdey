"use client";

// A hand-drawn mark (underline, circle, bracket…) on a word, drawn the first time it is on screen. react-rough-notation
// loads after hydration, so the words render first and simply stay unmarked without JavaScript; the mark adds no text.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { RoughNotationProps } from "react-rough-notation";
import { useApp } from "@/components/providers";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";

export type MarkKind = "underline" | "circle" | "box" | "bracket" | "highlight" | "strike" | "crossed-off";
export type MarkTone = "primary" | "fits" | "risk" | "fail" | "unknown" | "accent" | "ink";

type Rough = typeof import("react-rough-notation").RoughNotation;
type Padding = NonNullable<RoughNotationProps["padding"]>;
type Annotation = { isShowing(): boolean; show(): void };

const TYPE: Record<MarkKind, RoughNotationProps["type"]> = {
  underline: "underline",
  circle: "circle",
  box: "box",
  bracket: "bracket",
  highlight: "highlight",
  strike: "strike-through",
  "crossed-off": "crossed-off",
};

// Strokes are drawn in currentColor and the tone colours the SVG through CSS, so a theme switch recolours drawn marks
// in the same frame, with no redraw and no wait for the theme class to land.
const TONE: Record<MarkTone, string> = {
  primary: "[&>svg]:text-primary",
  fits: "[&>svg]:text-fits-glyph",
  risk: "[&>svg]:text-risk-glyph",
  fail: "[&>svg]:text-fail-glyph",
  unknown: "[&>svg]:text-unknown-glyph",
  accent: "[&>svg]:text-accent",
  ink: "[&>svg]:text-foreground",
};

const BRACKETS: NonNullable<RoughNotationProps["brackets"]> = ["left", "right"];

// Strike, crossed-off and highlight ignore padding; brackets stand out twice their side padding.
const PADDING: Record<MarkKind, Padding> = {
  underline: 2,
  circle: [2, 6],
  box: [2, 4],
  bracket: [3, 4],
  highlight: 0,
  strike: 0,
  "crossed-off": 0,
};

// Circles, boxes and brackets reach past the word: reserve that room so they never cross the neighbouring words.
function reserve(kind: MarkKind, padding: Padding) {
  const reach = kind === "bracket" ? 2 : kind === "circle" || kind === "box" ? 1 : 0;
  if (!reach) return undefined;
  const [, right, , left] = typeof padding === "number" ? [padding, padding, padding, padding] : padding.length === 2 ? [...padding, ...padding] : padding;
  return { paddingLeft: left * reach, paddingRight: right * reach };
}

let loading: Promise<Rough | undefined> | undefined;
// One download for every mark; offline or blocked, the words just stay unmarked.
const loadRough = () =>
  (loading ??= import("react-rough-notation").then(
    (module) => module.RoughNotation,
    () => {
      loading = undefined;
      return undefined;
    },
  ));

const waiting = new Map<Element, () => void>();
let observer: IntersectionObserver | undefined;

// One observer for every mark on the page; a mark is released the first time it is (almost) fully on screen.
function whenSeen(element: Element, onSeen: () => void) {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.intersectionRatio < 0.9) continue;
        waiting.get(entry.target)?.();
        waiting.delete(entry.target);
        observer?.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.9 },
  );
  waiting.set(element, onSeen);
  observer.observe(element);
  return () => {
    waiting.delete(element);
    observer?.unobserve(element);
  };
}

export function RoughMark({
  kind,
  tone = "primary",
  show = true,
  inView = true,
  delayMs = 0,
  animationDuration = 420,
  strokeWidth = 2,
  padding,
  multiline = false,
  brackets,
  iterations,
  className,
  children,
}: {
  kind: MarkKind;
  tone?: MarkTone;
  /** The caller's switch (a scrub passing a threshold, a result arriving). Hiding and showing again redraws. */
  show?: boolean;
  /** Wait until the mark is on screen; once seen it stays released. */
  inView?: boolean;
  delayMs?: number;
  animationDuration?: number;
  strokeWidth?: number;
  padding?: Padding;
  /** Mark every line of a phrase that wraps; the wrapper then stays inline so the phrase can wrap. */
  multiline?: boolean;
  /** Sides for kind="bracket"; left and right by default. */
  brackets?: RoughNotationProps["brackets"];
  /** Strokes per mark: 2 (1 for highlight) by default. */
  iterations?: number;
  className?: string;
  children: ReactNode;
}) {
  const { locale } = useApp();
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const wrapper = useRef<HTMLSpanElement>(null);
  const annotation = useRef<Annotation | null>(null);
  const [Rough, setRough] = useState<Rough>();
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    let live = true;
    void loadRough().then((component) => {
      if (live && component) setRough(() => component);
    });
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    const element = wrapper.current;
    if (!inView || seen || !element) return;
    return whenSeen(element, () => setSeen(true));
  }, [inView, seen]);

  // Strokes are measured once: re-measure, without animating again, after a font swap, a width change or a language switch.
  useEffect(() => {
    const redraw = () => {
      if (annotation.current?.isShowing()) annotation.current.show();
    };
    redraw();
    let width = window.innerWidth;
    let timer = 0;
    const onResize = () => {
      // Phones change only the height while the address bar slides; that moves nothing.
      if (Math.abs(window.innerWidth - width) < 2) return;
      width = window.innerWidth;
      window.clearTimeout(timer);
      timer = window.setTimeout(redraw, 150);
    };
    window.addEventListener("resize", onResize, { passive: true });
    document.fonts?.addEventListener("loadingdone", redraw);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", onResize);
      document.fonts?.removeEventListener("loadingdone", redraw);
    };
  }, [locale]);

  // react-rough-notation redraws whenever padding changes identity; callers pass inline arrays, so keep one per value.
  const paddingKey = JSON.stringify(padding ?? PADDING[kind]);
  const resolvedPadding = useMemo(() => JSON.parse(paddingKey) as Padding, [paddingKey]);
  const sides = brackets ?? (kind === "bracket" ? BRACKETS : undefined);
  const strokes = iterations ?? (kind === "highlight" ? 1 : 2);

  return (
    <span
      ref={wrapper}
      className={cn(
        // relative: the SVG is placed against this wrapper, so the mark moves with its word when content above shifts.
        // size-px: rough-notation's SVG is a 100px box that draws outside itself anyway (overflow: visible), and near the
        // right edge that box would widen the page.
        "relative [&>svg]:size-px!",
        multiline ? "inline" : "inline-block",
        TONE[tone],
        // A highlight sits behind the words: keep it a tint so they stay readable in both themes.
        kind === "highlight" && tone !== "accent" && "[&>svg]:opacity-25",
        className,
      )}
      style={reserve(kind, resolvedPadding)}
    >
      {Rough ? (
        <Rough
          // These options are read once when the mark is created.
          key={`${kind}-${multiline}-${strokes}-${String(sides)}`}
          type={TYPE[kind]}
          show={show && (!inView || seen)}
          animate={!reduced}
          animationDelay={reduced ? 0 : delayMs}
          animationDuration={animationDuration}
          strokeWidth={strokeWidth}
          padding={resolvedPadding}
          multiline={multiline}
          brackets={sides}
          iterations={strokes}
          getAnnotationObject={(created) => {
            annotation.current = created;
            // Decorative only: keep the SVG out of the accessibility tree.
            wrapper.current?.querySelector(":scope > svg")?.setAttribute("aria-hidden", "true");
          }}
        >
          {children}
        </Rough>
      ) : (
        <span>{children}</span>
      )}
    </span>
  );
}
