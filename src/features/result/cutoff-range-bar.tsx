"use client";

import type { Verdict } from "@/contracts";
import { useApp } from "@/components/providers";
import { RoughMark } from "@/components/site/rough-mark";
import { formatTemplate } from "@/i18n";
import { splitTemplate } from "./copy";

const fraction = (value: number, max: number) => Math.min(1, Math.max(0, value / max));
const pct = (value: number, max: number) => `${fraction(value, max) * 100}%`;

/**
 * Two separate scales that are never merged (PRD §6.5): the UTME score (0–400) is judged against the minimum,
 * while last cycle's cut-offs are aggregates (0–100) of UTME, O'level and Post-UTME and are shown for reference only.
 */
export function CutoffRangeBar({
  score,
  utmeScore,
  institution,
  cycle,
}: {
  score: NonNullable<Verdict["score"]>;
  utmeScore?: number;
  institution: string;
  cycle: number; // the admission cycle the course requirement is for
}) {
  const s = useApp().t.result.score;
  const meets = utmeScore === undefined ? undefined : utmeScore >= score.minUtme;
  const whose = score.minIsNational ? s.national : formatTemplate(s.institution, { institution });
  const [minBefore, minAfter] = splitTemplate(s.minimum, { cycle: score.cycle }, "min");
  const [noneBefore, noneAfter] = splitTemplate(s.yoursNone, {}, "none");
  const [scoreBefore, scoreAfter] = splitTemplate(meets ? s.yoursAbove : s.yoursBelow, { whose }, "score");
  return (
    <div className="space-y-6">
      <figure>
        <figcaption className="mb-2 text-sm text-muted-foreground">{s.scale}</figcaption>
        <div className="relative h-2" aria-hidden>
          <div className="absolute inset-0 overflow-hidden rounded-full bg-border">
            {/* Scaled, not sized: the fill grows on the compositor and never reflows the bar. */}
            <div
              className="absolute inset-0 origin-left bg-primary/30 animate-[grow-x_var(--dur-calm)_var(--ease-out)_both]"
              style={{ transform: `scaleX(${fraction(score.minUtme, 400)})` }}
            />
          </div>
          <div className="absolute -top-1.5 h-5 w-0.5 -translate-x-1/2 bg-foreground" style={{ left: pct(score.minUtme, 400) }} />
          {utmeScore !== undefined && (
            <div
              className={`absolute -top-1 size-4 -translate-x-1/2 rounded-full border-2 border-card animate-in fade-in zoom-in-50 fill-mode-both duration-(--dur-base) ease-out ${meets ? "bg-fits-glyph" : "bg-fail-glyph"}`}
              style={{ left: pct(utmeScore, 400), animationDelay: "var(--dur-base)" }}
            />
          )}
        </div>
        <p className="mt-2 text-sm">
          {minBefore}
          <span className="font-mono font-medium tabular-nums">{score.minUtme}</span>
          {minAfter}
          {utmeScore === undefined && (
            <>
              {" · "}
              {noneBefore}
              <span className="font-medium">{s.none}</span>
              {noneAfter}
            </>
          )}
          {utmeScore !== undefined && (
            <>
              {" · "}
              {scoreBefore}
              {/* The one mark in this card: the reader's own score, boxed in the colour of how it compares. */}
              {/* mx-1: the rough box wobbles past its reserved padding and would cross the comma that follows. */}
              <RoughMark kind="box" tone={meets ? "fits" : "fail"} className="mx-1">
                <span className="font-mono font-medium tabular-nums">{utmeScore}</span>
              </RoughMark>
              {scoreAfter}
            </>
          )}
        </p>
        {score.cycle < cycle && <p className="mt-1 text-sm text-muted-foreground">{formatTemplate(s.older, { cycle, scoreCycle: score.cycle })}</p>}
      </figure>

      {score.lastCutoffs.length > 0 ? (
        <figure>
          <figcaption className="mb-2 text-sm text-muted-foreground">{formatTemplate(s.lastCutoff, { cycle: score.lastCutoffs[0].cycle })}</figcaption>
          <div className="relative h-2 rounded-full bg-border" aria-hidden>
            {score.lastCutoffs.map((c) => (
              <div key={c.list} className="absolute -top-1 size-4 -translate-x-1/2 rounded-full border-2 border-card bg-seat-filled" style={{ left: pct(c.value, 100) }} />
            ))}
          </div>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {score.lastCutoffs.map((c) => (
              <li key={c.list}>
                <span className="capitalize">{c.list === "elds" ? "ELDS" : c.list}</span> <span className="font-mono font-medium tabular-nums">{c.value}</span>
              </li>
            ))}
          </ul>
          {score.lastCutoffs[0].formula && <p className="mt-1 text-sm text-muted-foreground">{formatTemplate(s.formula, { formula: score.lastCutoffs[0].formula })}</p>}
        </figure>
      ) : (
        <p className="text-sm text-muted-foreground">{s.noCutoff}</p>
      )}
    </div>
  );
}
