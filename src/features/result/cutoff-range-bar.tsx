import type { Verdict } from "@/contracts";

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
  const meets = utmeScore === undefined ? undefined : utmeScore >= score.minUtme;
  const whose = score.minIsNational ? "the national minimum" : `${institution}'s minimum`;
  return (
    <div className="space-y-6">
      <figure>
        <figcaption className="mb-2 text-sm text-muted-foreground">UTME score, out of 400</figcaption>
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
          Minimum: <span className="font-mono font-medium tabular-nums">{score.minUtme}</span> ({score.cycle})
          {utmeScore === undefined && (
            <>
              {" · "}Yours: <span className="font-medium">not written yet</span>
            </>
          )}
          {utmeScore !== undefined && (
            <>
              {" · "}Yours: <span className="font-mono font-medium tabular-nums">{utmeScore}</span>, {meets ? "at or above" : "below"} {whose}
            </>
          )}
        </p>
        {score.cycle < cycle && (
          <p className="mt-1 text-sm text-muted-foreground">
            The {cycle} minimums are not published yet, so this is the {score.cycle} figure. It can change.
          </p>
        )}
      </figure>

      {score.lastCutoffs.length > 0 ? (
        <figure>
          <figcaption className="mb-2 text-sm text-muted-foreground">
            Last cut-off ({score.lastCutoffs[0].cycle}), aggregate out of 100. For reference only: it combines UTME, O&apos;level and Post-UTME, so a UTME score alone can&apos;t be compared with it.
          </figcaption>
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
          {score.lastCutoffs[0].formula && <p className="mt-1 text-sm text-muted-foreground">Formula: {score.lastCutoffs[0].formula}</p>}
        </figure>
      ) : (
        <p className="text-sm text-muted-foreground">Last cut-off: no official list found.</p>
      )}
    </div>
  );
}
