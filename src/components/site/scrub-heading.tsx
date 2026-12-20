"use client";

// A heading whose words rise and fade in as `progress` (from useScrollProgress) runs 0 → 1, and type themselves in the
// first time it is on screen; marked parts get a rough mark near the end. At progress 1, the SSR default, it is the
// plain, complete heading: same text, no inline styles.
import { Fragment, useRef } from "react";
import { RoughMark, type MarkKind, type MarkTone } from "@/components/site/rough-mark";
import { useScramble } from "@/components/site/scramble-text";
import { lastWord, tokenize } from "@/lib/scramble";
import { easeOutCubic, rangeProgress } from "@/lib/scroll-scrub";
import { cn } from "@/lib/utils";

export type ScrubPart = { text: string; mark?: { kind: MarkKind; tone?: MarkTone } };

// Each word rises across half the scrub, staggered so the last word lands exactly at 1.
const SPREAD = 0.5;
const RISE_PX = 24;
const MARK_AT = 0.6;

export function ScrubHeading({
  as: Tag = "h2",
  id,
  progress = 1,
  parts,
  className,
}: {
  as?: "h1" | "h2" | "h3";
  id?: string;
  progress?: number;
  /** The heading text in order, spaces included; a part with `mark` gets one mark over all its words. */
  parts: readonly ScrubPart[];
  className?: string;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  const { words, parts: tokens } = tokenize(parts.map((part) => part.text));
  const scramble = useScramble(ref, words);
  const total = words.length;

  const style = (index: number) => {
    if (progress >= 1) return undefined;
    const from = total > 1 ? (index / (total - 1)) * SPREAD : 0;
    const t = easeOutCubic(rangeProgress(progress, from, from + 1 - SPREAD));
    return { transform: `translateY(${((1 - t) * RISE_PX).toFixed(1)}px)`, opacity: Number((0.12 + 0.88 * t).toFixed(3)) };
  };

  return (
    <Tag ref={ref} id={id} className={className}>
      {parts.map((part, i) => {
        const pieces = tokens[i].map((token, j) =>
          token.word === undefined ? (
            token.text
          ) : (
            <span key={j} className={cn("inline-block", progress < 1 && "will-change-transform")} style={style(token.word)}>
              {scramble.word(token.word)}
            </span>
          ),
        );
        const last = lastWord(tokens[i]);
        // The mark waits for its words to read as themselves, so it frames the real words.
        return part.mark ? (
          <RoughMark key={i} kind={part.mark.kind} tone={part.mark.tone} show={progress >= MARK_AT && (last === undefined || scramble.resolved(last))}>
            {pieces}
          </RoughMark>
        ) : (
          <Fragment key={i}>{pieces}</Fragment>
        );
      })}
    </Tag>
  );
}
