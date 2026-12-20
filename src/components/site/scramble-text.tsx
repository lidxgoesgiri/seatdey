"use client";

// Heading words that type themselves in: random letters lock into the real word, left to right, the first time the
// heading is on screen. The real word keeps its place (opacity 0) under an aria-hidden overlay, so nothing moves and the
// heading's name is always the real text. The server render, no JavaScript, reduced motion, the form (/check) and a
// result (/r) get the plain words.
import { usePathname } from "next/navigation";
import { Fragment, useEffect, useRef, useState, type ComponentProps, type ReactNode, type RefObject } from "react";
import { RoughMark } from "@/components/site/rough-mark";
import { useMediaQuery } from "@/hooks/use-media-query";
import { hasLetter, lastWord, plainHeadings, scrambleMs, scrambleWord, textSeed, TICK_MS, tokenize, wordDelay, WORD_MS } from "@/lib/scramble";

const waiting = new Map<Element, () => void>();
let observer: IntersectionObserver | undefined;

// One observer for every heading on the page; a heading starts the moment any of it comes on screen.
function whenSeen(element: Element, onSeen: () => void) {
  if (typeof IntersectionObserver === "undefined") {
    onSeen();
    return () => {};
  }
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        waiting.get(entry.target)?.();
        waiting.delete(entry.target);
        observer?.unobserve(entry.target);
      }
    },
    { threshold: 0 },
  );
  waiting.set(element, onSeen);
  observer.observe(element);
  return () => {
    waiting.delete(element);
    observer?.unobserve(element);
  };
}

// Centred in the word's own line box, the letters share the real word's baseline; clipped to its width.
const OVERLAY = "pointer-events-none absolute inset-0 flex items-center overflow-x-clip whitespace-nowrap select-none";

/** The same nodes in every state, so screen readers never see the word change: only the overlay comes and goes. */
function Word({ text, shown }: { text: string; shown: string | null }) {
  return (
    // inline-block: next to an inline word with a positioned child, Chrome drops the spaces from the heading's name.
    <span className="relative inline-block">
      {shown !== null && (
        <span aria-hidden className={OVERLAY}>
          {shown}
        </span>
      )}
      <span className={shown !== null ? "opacity-0" : undefined}>{text}</span>
    </span>
  );
}

type Run = { text: string; count: number; start: number };

/**
 * Scramble state for one heading's words, in order; it starts once any of `ref`'s element is on screen and plays once.
 * Remount (a new `key`) to play it again. A language switch shows the new words as they are.
 */
export function useScramble(ref: RefObject<Element | null>, words: readonly string[]) {
  // False on the server and while hydrating, so the first render is the plain heading. Off on the form and a result.
  const plain = plainHeadings(usePathname());
  const motion = useMediaQuery("(prefers-reduced-motion: no-preference)") && !plain;
  const text = words.join(" ");
  const count = words.length;
  const [run, setRun] = useState<Run | null>(null);
  const [tick, setTick] = useState(0);
  const [over, setOver] = useState(false);
  const armed = motion && !over && !run;

  useEffect(() => {
    const element = ref.current;
    if (!armed || !element || !count) return;
    return whenSeen(element, () => setRun({ text, count, start: performance.now() }));
  }, [armed, ref, text, count]);

  // One frame loop per running heading; it re-renders only when the letters change (each tick) and stops at the end.
  useEffect(() => {
    if (!run || !motion || over) return;
    let frame = 0;
    const end = scrambleMs(run.count);
    const step = (now: number) => {
      const elapsed = now - run.start;
      if (elapsed >= end) return setOver(true);
      setTick(Math.max(0, Math.floor(elapsed / TICK_MS)));
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [run, motion, over]);

  // A run belongs to the words it started with: new words mid-run (a language switch) show as they are.
  const running = motion && !over && run?.text === text;
  // Plain words until the run starts: a heading off screen (a restored scroll position) must still read as itself.
  const live = running;
  const seed = textSeed(text);
  const elapsed = (i: number) => (running ? tick * TICK_MS - wordDelay(i, count) : -1);

  return {
    /** Word `i`: scrambled while the heading runs, the plain word otherwise. */
    word: (i: number): ReactNode =>
      hasLetter(words[i]) ? <Word text={words[i]} shown={live ? scrambleWord(words[i], elapsed(i), running ? tick : 0, seed + i) : null} /> : words[i],
    /** Whether word `i` reads as itself; a mark on it waits for this, so it measures and frames the real word. */
    resolved: (i: number) => !(armed || running) || elapsed(i) >= WORD_MS,
  };
}

export type ScramblePart = { text: string; mark?: Omit<ComponentProps<typeof RoughMark>, "children"> };

/**
 * Heading text that types itself in the first time it is on screen; put it inside the heading element. A part with
 * `mark` gets a RoughMark, drawn once its words are real (and its own `show` allows). Key it to play again.
 */
export function ScrambleText({ text = "", parts = [{ text }] }: { text?: string; parts?: readonly ScramblePart[] }) {
  const ref = useRef<HTMLSpanElement>(null);
  const { words, parts: tokens } = tokenize(parts.map((part) => part.text));
  const scramble = useScramble(ref, words);
  return (
    <span ref={ref}>
      {parts.map((part, i) => {
        const content = tokens[i].map((token, j) => (token.word === undefined ? token.text : <Fragment key={j}>{scramble.word(token.word)}</Fragment>));
        if (!part.mark) return <Fragment key={i}>{content}</Fragment>;
        const last = lastWord(tokens[i]);
        return (
          <RoughMark key={i} {...part.mark} show={part.mark.show !== false && (last === undefined || scramble.resolved(last))}>
            {content}
          </RoughMark>
        );
      })}
    </span>
  );
}
