import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { loadDataset } from "@/data/load";
import { checkProfile } from "@/engine";
import { outcomeCopy } from "@/features/result/copy";
import { OUTCOME_STATUS, VerdictGlyph } from "@/features/result/verdict-glyph";
import { CountdownChip } from "@/features/landing/countdown-chip";
import { Faq } from "@/features/landing/faq";
import { SeatMap } from "@/features/landing/seat-map";
import { findProgramme } from "@/lib/catalog";
import { encodeShare } from "@/lib/share";

const EMPTY_PLACES =
  "As of November 2026, 701,805 of 1,352,297 admission places (52%) were still unfilled.";

export default function Home() {
  const data = loadDataset();
  // 3–4 chips, one per outcome first (PRD §5.5.1), so four taps show the whole range of results.
  const firstPerOutcome = data.demos.filter((d, i, all) => all.findIndex((x) => x.expectedOutcome === d.expectedOutcome) === i);
  const picked = [...firstPerOutcome, ...data.demos.filter((d) => !firstPerOutcome.includes(d))].slice(0, 4);
  const demos = picked.map((d) => ({
    ...d,
    href: `/r#${encodeShare({ v: 1, dataVersion: data.dataVersion, profile: d.profile, demoId: d.id })}`,
  }));
  // The preview is computed at build time, so the first screen never waits on data or JavaScript.
  const preview = demos[0] && { demo: demos[0], result: checkProfile(demos[0].profile, data, { asOf: "2026-12-16" }) };
  const previewCourse = preview && findProgramme(data, preview.result.verdict.programmeId);
  const covered = data.institutions.flatMap((i) => i.programmes).filter((p) => p.requirement);

  return (
    <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
      <section className="grid gap-10 py-10 lg:grid-cols-12 lg:items-center lg:py-16">
        <div className="lg:col-span-7">
          <CountdownChip />
          <h1 className="mt-5 text-display">Find the course where a seat is waiting for you.</h1>
          <p className="mt-4 max-w-[52ch] text-lead text-muted-foreground">
            Check your UTME subjects, O&apos;level grades and score against published requirements. Free, no sign-up.
          </p>
          <Link
            href="/check"
            className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-lg bg-primary px-6 text-base font-semibold text-primary-foreground transition-[background-color,transform] duration-(--dur-fast) hover:bg-primary-hover active:scale-[0.98]"
          >
            Check my course <ArrowRight aria-hidden className="size-4" />
          </Link>
          {demos.length > 0 && (
            <div className="mt-6">
              <p className="text-sm font-semibold text-muted-foreground">Or see an example:</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {demos.map((d) => (
                  <li key={d.id}>
                    <Link
                      href={d.href}
                      aria-label={`Example: ${d.label}`}
                      className="inline-flex min-h-11 items-center rounded-full border border-input bg-card px-4 text-[0.9375rem] font-semibold transition-colors duration-(--dur-fast) hover:bg-accent hover:text-accent-foreground"
                    >
                      {d.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {preview && previewCourse && (
          <Link href={preview.demo.href} className="group block rounded-2xl border border-border bg-card p-5 shadow-sm lg:col-span-5">
            <div className="flex items-center justify-between">
              <Badge variant="outline">Demo</Badge>
              <span className="text-sm text-muted-foreground">{preview.demo.label}</span>
            </div>
            <div className="mt-4 flex items-start gap-3">
              <VerdictGlyph status={OUTCOME_STATUS[preview.result.verdict.outcome]} className="size-8" />
              <div>
                <p className="text-title">{outcomeCopy(preview.result.verdict.outcome, preview.result.verdict.reasons).label}</p>
                <p className="font-mono text-sm text-muted-foreground">
                  {previewCourse.programme.name}, {previewCourse.institution.shortName}
                </p>
              </div>
            </div>
            <p className="mt-3">{preview.result.verdict.reasons.find((r) => r.status === "fail" || r.status === "risk")?.text}</p>
            <p className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">
              See why <ArrowRight aria-hidden className="size-4 transition-transform duration-(--dur-fast) group-hover:translate-x-0.5" />
            </p>
          </Link>
        )}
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

      <section aria-labelledby="faq-title" className="border-t border-border py-12">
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
