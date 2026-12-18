import { ArrowRight, Info, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PointerHighlight } from "@/components/ui/pointer-highlight";
import { loadDataset } from "@/data/load";
import { outcomeCopy } from "@/features/result/copy";
import { OUTCOME_STATUS, VerdictGlyph } from "@/features/result/verdict-glyph";
import { CountdownChip } from "@/features/landing/countdown-chip";
import { Faq } from "@/features/landing/faq";
import { PidginBox } from "@/features/landing/pidgin-box";
import { SeatMap } from "@/features/landing/seat-map";
import { sourcesRead } from "@/lib/catalog";
import { encodeShare } from "@/lib/share";

const EMPTY_PLACES =
  "2026 admission session, nationwide: as of November 2026, 701,805 of 1,352,297 admission places (52%) were still unfilled.";

export default function Home() {
  const data = loadDataset();
  // One example per outcome first (PRD §5.5.1), then more "Fits" ones, so the examples are not mostly bad news.
  const firstPerOutcome = data.demos.filter((d, i, all) => all.findIndex((x) => x.expectedOutcome === d.expectedOutcome) === i);
  const rest = data.demos.filter((d) => !firstPerOutcome.includes(d)).sort((a, b) => Number(b.expectedOutcome === "FITS") - Number(a.expectedOutcome === "FITS"));
  const demos = [...firstPerOutcome, ...rest].slice(0, 4).map((d) => ({
    ...d,
    outcome: outcomeCopy(d.expectedOutcome, []).label,
    href: `/r#${encodeShare({ v: 1, dataVersion: data.dataVersion, profile: d.profile, demoId: d.id })}`,
  }));
  const covered = data.institutions.flatMap((i) => i.programmes).filter((p) => p.requirement);
  const readOn = sourcesRead(data);

  return (
    <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
      {/* Phones get promise, CTA, the Pidgin box, then examples; desktop keeps the box in the right column. */}
      <section className="grid gap-8 py-10 lg:grid-cols-12 lg:gap-x-10 lg:py-16">
        <div className="lg:col-span-7">
          <CountdownChip />
          <h1 className="mt-5 text-display">
            Find the course where a{" "}
            <PointerHighlight rectangleClassName="text-fits-glyph" pointerClassName="text-fits-glyph">
              seat
            </PointerHighlight>{" "}
            is waiting for you.
          </h1>
          <p className="mt-4 max-w-[52ch] text-lead text-muted-foreground">
            Check your UTME subjects, O&apos;level grades and score against published requirements. Free, no sign-up.
          </p>
          <Button asChild size="cta" className="group/cta mt-6">
            <Link href="/check">
              Check my course
              <ArrowRight aria-hidden className="size-4 transition-transform duration-(--dur-fast) ease-move group-hover/cta:translate-x-0.5" />
            </Link>
          </Button>
          <p className="mt-3 flex items-start gap-2 text-sm text-muted-foreground">
            <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-fits-glyph" />
            <span>
              {covered.length} courses · {data.institutions.length} universities · official sources{readOn && ` read ${readOn}`}.{" "}
              <Link href="/sources" className="font-semibold text-primary underline-offset-4 hover:underline">
                See them
              </Link>
            </span>
          </p>
          <p className="mt-2 flex items-start gap-2 text-sm text-muted-foreground">
            <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
            <span>Not affiliated with JAMB or any university. Meeting the minimums is not an admission offer.</span>
          </p>
        </div>

        <div className="lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1 lg:self-center">
          <PidginBox />
        </div>

        <div className="lg:col-span-7">
          {demos.length > 0 && (
            <div>
              <p className="text-sm font-semibold text-muted-foreground">Or see an example:</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {demos.map((d) => (
                  <li key={d.id}>
                    <Link
                      href={d.href}
                      aria-label={`Example: ${d.label}. Result: ${d.outcome}`}
                      className="inline-flex min-h-11 items-center gap-2 rounded-2xl border border-input bg-card px-4 py-2 text-left text-[0.9375rem] transition-[background-color,color,box-shadow,transform] duration-(--dur-fast) hover:-translate-y-0.5 hover:bg-accent hover:text-accent-foreground hover:shadow-sm active:translate-y-0 active:scale-[0.98]"
                    >
                      <VerdictGlyph status={OUTCOME_STATUS[d.expectedOutcome]} className="size-4 shrink-0" />
                      <span className="shrink-0 whitespace-nowrap font-semibold">{d.outcome}</span>
                      <span className="text-muted-foreground">{d.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      <section aria-labelledby="seats-title" className="grid gap-8 border-t border-border py-12 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-5">
          <SeatMap caption={EMPTY_PLACES} />
        </div>
        <div className="lg:col-span-7">
          <h2 id="seats-title" className="text-heading">
            Seats are waiting, just not always where everyone applies.
          </h2>
          <p className="mt-3 max-w-[60ch] text-muted-foreground">
            {EMPTY_PLACES} Each filled seat here is a taken place; the green one could be yours.{" "}
            <a
              href="https://edugist.org/jamb-nigerian-universities-leave-over-700000-admission-slots-unfilled-in-2026/"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              Source: Edugist<span className="sr-only"> (opens in new tab)</span>
            </a>
          </p>
        </div>
      </section>

      <section aria-labelledby="how-title" className="border-t border-border py-12">
        <h2 id="how-title" className="text-heading">
          How it works
        </h2>
        <ol className="mt-6 space-y-6">
          {[
            ["Tell us your course and UTME subjects", "Pick the course first, so every next step shows what it needs."],
            ["Add your O'level grades", "WAEC, NECO or NABTEB, one or two sittings, or results you're still awaiting."],
            ["See what fits, and why", "Each line links to the official source we read, with the date. If it doesn't fit, we show what you can still change."],
          ].map(([title, body], i) => (
            <li key={title} className="flex gap-4">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent font-mono font-semibold text-accent-foreground">{i + 1}</span>
              <div>
                <p className="font-semibold">{title}</p>
                <p className="max-w-[60ch] text-muted-foreground">{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="cover-title" className="border-t border-border py-12">
        <h2 id="cover-title" className="text-heading">
          What we cover
        </h2>
        <p className="mt-3 max-w-[60ch] text-muted-foreground">
          {covered.length} courses at {data.institutions.length} institutions, checked against official sources. Anything else gets “Can&apos;t tell”.{" "}
          <Link href="/sources" className="font-semibold text-primary underline-offset-4 hover:underline">
            See sources and coverage
          </Link>
        </p>
      </section>

      <section id="faq" aria-labelledby="faq-title" className="scroll-mt-6 border-t border-border py-12">
        <h2 id="faq-title" className="text-heading">
          Questions
        </h2>
        <div className="mt-4 max-w-[760px]">
          <Faq />
        </div>
      </section>
    </div>
  );
}
