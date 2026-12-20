"use client";

import { ArrowRight, Info, RotateCcw, Scale, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import type { Outcome } from "@/contracts";
import { useApp } from "@/components/providers";
import { RoughMark } from "@/components/site/rough-mark";
import { useScramble } from "@/components/site/scramble-text";
import { Button } from "@/components/ui/button";
import { OUTCOME_STATUS, VerdictGlyph } from "@/features/result/verdict-glyph";
import { CountdownChip } from "@/features/landing/countdown-chip";
import { LINK, Marked } from "@/features/landing/section";
import { formatTemplate } from "@/i18n";
import { lastWord, tokenize, type Token } from "@/lib/scramble";
import { cn } from "@/lib/utils";

// The entrance is CSS from the first paint, before hydration, so nothing flashes; without JavaScript (noscript) or with
// reduced motion (motion-safe) it never runs and the hero is simply there. Words start at 10% opacity, so they paint at once.
const RISE =
  "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3 motion-safe:fill-mode-both animation-duration-500 ease-out noscript:animate-none";
const WORD =
  "motion-safe:animate-in motion-safe:fade-in-10 motion-safe:slide-in-from-bottom-[0.4em] motion-safe:fill-mode-both animation-duration-700 ease-out noscript:animate-none";
const WORD_START = 100;
const WORD_STAGGER = 60;

const delay = (ms: number) => ({ animationDelay: `${ms}ms` });

/** The headline: its words rise in and type themselves in; Replay remounts it (a new key) to play both again. */
function HeroTitle({ entering }: { entering: boolean }) {
  const { title } = useApp().t.landing.hero;
  const ref = useRef<HTMLHeadingElement>(null);
  const { words, parts } = tokenize([title.before, title.marked, title.after]);
  const scramble = useScramble(ref, words);
  const [before, marked, after] = parts;
  const rise = (word: number) => ({ className: cn("inline-block", entering && WORD), style: entering ? delay(WORD_START + word * WORD_STAGGER) : undefined });
  const rising = (list: Token[]) => list.map((token, i) => (token.word === undefined ? token.text : <span key={i} {...rise(token.word)}>{scramble.word(token.word)}</span>));
  const last = lastWord(marked);
  return (
    <h1 ref={ref} className="mt-5 text-display-xl text-balance">
      {rising(before)}
      <span {...rise(marked.find((token) => token.word !== undefined)?.word ?? 0)}>
        {/* Drawn once the entrance has landed and the word reads as itself. */}
        <RoughMark kind="underline" tone="fits" show={!entering && (last === undefined || scramble.resolved(last))} animationDuration={600}>
          <em>{marked.map((token, i) => (token.word === undefined ? token.text : <Fragment key={i}>{scramble.word(token.word)}</Fragment>))}</em>
        </RoughMark>
      </span>
      {rising(after)}
    </h1>
  );
}

/** Chip, promise, CTA and the trust facts, with a one-time entrance (≤ 2 s) that the Replay button can run again. */
export function HeroIntro({ courses, universities, readOn }: { courses: number; universities: number; readOn?: string }) {
  const { t } = useApp();
  const h = t.landing.hero;
  const root = useRef<HTMLDivElement>(null);
  // True while the entrance classes are on; they come off when it ends, so a language switch never replays it.
  const [entering, setEntering] = useState(true);
  const [replays, setReplays] = useState(0);

  useEffect(() => {
    const node = root.current;
    if (!entering || !node) return;
    let live = true;
    // Browsers without getAnimations (before Safari 13.1) skip the wait; the CSS entrance still plays.
    const entrance = (node.getAnimations?.({ subtree: true }) ?? []).filter((a) => (a as CSSAnimation).animationName === "enter");
    // Reduced motion has no entrance: this settles at once and the mark on "seat" draws without moving.
    void Promise.allSettled(entrance.map((a) => a.finished)).then(() => {
      if (live) setEntering(false);
    });
    return () => {
      live = false;
    };
  }, [entering]);

  // When the last word has started rising: the lead, CTA and facts fade up around it, so everything lands by ~1.4 s.
  const wordsStarted = WORD_START + tokenize([h.title.before, h.title.marked, h.title.after]).words.length * WORD_STAGGER;

  return (
    <div ref={root}>
      <div className="max-w-5xl">
        <div className={cn(entering && RISE)}>
          <CountdownChip />
        </div>
        <HeroTitle key={replays} entering={entering} />
      </div>

      <div className="mt-5 grid gap-6 lg:mt-8 lg:grid-cols-12 lg:gap-x-10">
        <div className="lg:col-span-7">
          <p className={cn("max-w-2xl text-lg leading-relaxed text-muted-foreground sm:text-xl", entering && RISE)} style={entering ? delay(wordsStarted - 300) : undefined}>
            {h.lead}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2">
            <div className={cn(entering && RISE)} style={entering ? delay(wordsStarted - 150) : undefined}>
              <Button asChild size="lg" className="group/cta">
                <Link href="/check">
                  {h.cta}
                  <ArrowRight aria-hidden className="size-4 transition-transform duration-(--dur-fast) ease-move group-hover/cta:translate-x-0.5" />
                </Link>
              </Button>
            </div>
            {/* Plays the entrance again (WCAG 2.2.2). Not part of a replay's fade, so it keeps its focus ring in view. */}
            <div className={cn("motion-reduce:hidden noscript:hidden", entering && replays === 0 && RISE)} style={entering && replays === 0 ? delay(wordsStarted) : undefined}>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setReplays((n) => n + 1);
                  setEntering(true);
                }}
                className="text-muted-foreground hover:text-foreground"
              >
                <RotateCcw aria-hidden />
                {h.replay}
              </Button>
            </div>
          </div>
        </div>

        <ul
          className={cn("grid content-start gap-3 text-sm text-muted-foreground lg:col-span-5 lg:border-l lg:pl-8", entering && RISE)}
          style={entering ? delay(wordsStarted) : undefined}
        >
          <li className="flex items-start gap-2">
            <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-fits-glyph" />
            <span>
              {formatTemplate(readOn ? h.coverage : h.coverageUndated, { courses, universities, date: readOn ?? "" })}{" "}
              <Link href="/sources" className={LINK}>
                {h.seeSources}
              </Link>
            </span>
          </li>
          <li className="flex items-start gap-2">
            <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
            <span>{h.independent}</span>
          </li>
          <li className="flex items-start gap-2 text-foreground">
            <Scale aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
            <span>
              <Marked text={h.ai} kind="underline" tone="primary" />
            </span>
          </li>
        </ul>
      </div>
    </div>
  );
}

export type SampleDemo = { id: string; name?: string; label: string; outcome: Outcome; href: string };

/** Worked examples as cards: 1 column on phones, 2 from sm, 4 on desktop. */
export function SampleCandidates({ demos }: { demos: SampleDemo[] }) {
  const { t } = useApp();
  const s = t.landing.samples;
  const labels: Record<string, string | undefined> = s.labels;
  return (
    <div className="mt-8">
      <p id="sample-candidates" className="text-sm font-medium text-muted-foreground">
        {s.title}
      </p>
      <ul aria-labelledby="sample-candidates" className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {demos.map((d) => {
          const outcome = t.common.verdict[d.outcome];
          const label = labels[d.id] ?? d.label;
          return (
            <li key={d.id}>
              <Link
                href={d.href}
                aria-label={formatTemplate(d.name ? s.named : s.unnamed, { name: d.name ?? "", label, outcome })}
                className="group/sample flex h-full min-h-11 flex-col gap-0.5 rounded-card border border-input bg-card px-4 py-3 text-[0.9375rem] transition-[background-color,border-color,transform] duration-(--dur-fast) ease-out hover:border-primary hover:bg-accent active:scale-[0.98]"
              >
                <span className="flex items-center gap-2">
                  <VerdictGlyph status={OUTCOME_STATUS[d.outcome]} label={outcome} className="size-4 shrink-0" />
                  <span className="font-medium">{outcome}</span>
                  <ArrowRight aria-hidden className="ml-auto size-4 shrink-0 text-muted-foreground transition-transform duration-(--dur-fast) ease-move group-hover/sample:translate-x-0.5" />
                </span>
                {d.name && <span className="mt-1.5 font-medium sm:mt-3">{d.name}</span>}
                <span className="text-muted-foreground">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
