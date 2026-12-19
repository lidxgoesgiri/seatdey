import { ArrowRight, Ban, Info, Scale, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { HandMark } from "@/components/site/hand-mark";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { loadDataset } from "@/data/load";
import { formatDay, outcomeCopy } from "@/features/result/copy";
import { OUTCOME_STATUS, VerdictGlyph } from "@/features/result/verdict-glyph";
import { CountdownChip } from "@/features/landing/countdown-chip";
import { Faq } from "@/features/landing/faq";
import { PidginBox } from "@/features/landing/pidgin-box";
import { SeatMap } from "@/features/landing/seat-map";
import { requirementStatus, sourcesRead } from "@/lib/catalog";
import { EVAL_EVIDENCE } from "@/lib/evidence";
import { encodeShare } from "@/lib/share";

const EMPTY_PLACES =
  "2026 admission session, nationwide: as of November 2026, 701,805 of 1,352,297 admission places (52%) were still unfilled.";

// Sample candidates lead with what JAMB's combination tool can't catch: a Post-UTME minimum, an awaited result, sittings.
const LEAD_DEMOS = ["demo-unilag-medicine-195", "demo-ui-law-pending-literature", "demo-ui-law-two-sittings", "demo-ui-computer-science-250"];
const DEMO_NAMES: Record<string, string> = {
  "demo-unilag-medicine-195": "Tunde",
  "demo-ui-law-pending-literature": "Funmi",
  "demo-ui-law-two-sittings": "Musa",
  "demo-ui-computer-science-250": "Ngozi",
  "demo-unilag-nursing-no-physics": "Ada",
  "demo-unilag-computer-science-no-further-maths": "Emeka",
  "demo-ui-medicine-no-physics": "Zainab",
};

const DOES_NOT = [
  "It isn’t affiliated with JAMB or any university.",
  "It doesn’t promise admission. “Fits” means you meet the published minimums.",
  "It doesn’t predict cut-off marks or Post-UTME results.",
  "It doesn’t register you or contact JAMB for you.",
  "It doesn’t store your answers or ask for your name, phone number or JAMB number.",
  "It doesn’t guess. A course without a confirmed rule gets “Can’t tell”.",
];

const LINK = "font-medium text-primary underline underline-offset-4 hover:decoration-2";
const BODY = "mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground";

function NewTabLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={LINK}>
      {children}
      <span className="sr-only"> (opens in new tab)</span>
    </a>
  );
}

export default function Home() {
  const data = loadDataset();
  // One example per outcome first (PRD §5.5.1), then more "Fits" ones, so the examples are not mostly bad news.
  const firstPerOutcome = data.demos.filter((d, i, all) => all.findIndex((x) => x.expectedOutcome === d.expectedOutcome) === i);
  const rest = data.demos.filter((d) => !firstPerOutcome.includes(d)).sort((a, b) => Number(b.expectedOutcome === "FITS") - Number(a.expectedOutcome === "FITS"));
  const lead = LEAD_DEMOS.flatMap((id) => data.demos.filter((d) => d.id === id));
  // A lead demo missing from the data leaves its slot to the selection above.
  const demos = [...lead, ...firstPerOutcome, ...rest]
    .filter((d, i, all) => all.indexOf(d) === i)
    .slice(0, 4)
    .map((d) => {
      const name = DEMO_NAMES[d.id];
      const outcome = outcomeCopy(d.expectedOutcome, []).label;
      return {
        ...d,
        outcome,
        who: name ? `${name} · ${d.label}` : d.label,
        ariaLabel: name ? `Example: ${name}, ${d.label}. Result: ${outcome}` : `Example: ${d.label}. Result: ${outcome}`,
        href: `/r#${encodeShare({ v: 1, dataVersion: data.dataVersion, profile: d.profile, demoId: d.id })}`,
      };
    });
  const covered = data.institutions.flatMap((i) => i.programmes).filter((p) => p.requirement);
  const verified = covered.filter((p) => requirementStatus(p.requirement) === "Verified").length;
  const readOn = sourcesRead(data);
  const { checks, parse } = EVAL_EVIDENCE;
  const ranOn = formatDay(EVAL_EVIDENCE.asOf);
  const passing =
    checks.passed === checks.total && parse.passed === parse.total ? "all passing" : `${checks.passed + parse.passed} of ${checks.total + parse.total} passing`;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className="reading-progress" aria-hidden />

      {/* Phones get promise, CTA, the Pidgin box, then examples; desktop keeps the box in the right column. */}
      <section className="grid gap-8 pt-8 pb-12 sm:pt-10 sm:pb-20 lg:grid-cols-12 lg:gap-x-10">
        <div className="lg:col-span-7">
          <CountdownChip />
          <h1 className="mt-5 text-display-xl">
            Find the course where a{" "}
            <HandMark kind="underline" markClassName="text-fits-glyph" delayMs={300}>
              <em>seat</em>
            </HandMark>{" "}
            is waiting for you.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
            Check your UTME subjects, O&apos;level grades and score against published requirements. Free, no sign-up.
          </p>
          <Button asChild size="lg" className="group/cta mt-6">
            <Link href="/check">
              Check my course
              <ArrowRight aria-hidden className="size-4 transition-transform duration-(--dur-fast) ease-move group-hover/cta:translate-x-0.5" />
            </Link>
          </Button>
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <p className="flex items-start gap-2">
              <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-fits-glyph" />
              <span>
                {covered.length} courses · {data.institutions.length} universities · official sources{readOn && ` read ${readOn}`}.{" "}
                <Link href="/sources" className={LINK}>
                  See them
                </Link>
              </span>
            </p>
            <p className="flex items-start gap-2">
              <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
              <span>Not affiliated with JAMB or any university. Meeting the minimums is not an admission offer.</span>
            </p>
          </div>
          <p className="mt-2 flex items-start gap-2 text-sm text-foreground">
            <Scale aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
            <span>AI never decides your result. Published requirements do, line by line.</span>
          </p>
        </div>

        <div className="lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1 lg:self-center">
          <PidginBox />
        </div>

        <div className="lg:col-span-7">
          {demos.length > 0 && (
            <div>
              <p id="sample-candidates" className="text-sm font-medium text-muted-foreground">
                Sample candidates, not real people:
              </p>
              <ul aria-labelledby="sample-candidates" className="mt-2 grid gap-2 sm:flex sm:flex-wrap">
                {demos.map((d) => (
                  <li key={d.id}>
                    {/* Phones stack the outcome over the candidate so every row lines up; two lines suit a card corner, not a pill. */}
                    <Link
                      href={d.href}
                      aria-label={d.ariaLabel}
                      className="flex min-h-11 flex-col justify-center gap-0.5 rounded-card border border-input bg-card px-3.5 py-2 text-[0.9375rem] transition-[background-color,transform] duration-(--dur-fast) ease-out hover:bg-accent active:scale-[0.98] sm:flex-row sm:items-center sm:gap-2 sm:rounded-chip"
                    >
                      <span className="flex items-center gap-2">
                        <VerdictGlyph status={OUTCOME_STATUS[d.expectedOutcome]} className="size-4 shrink-0" />
                        <span className="whitespace-nowrap font-medium">{d.outcome}</span>
                      </span>
                      <span className="pl-6 text-muted-foreground sm:pl-0">{d.who}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      <div className="divide-y divide-border">
        <section aria-labelledby="seats-title" className="grid gap-8 py-12 sm:py-24 lg:grid-cols-12 lg:items-center lg:gap-x-10">
          <div className="lg:col-span-7 lg:col-start-6">
            <Badge aria-hidden variant="muted" className="font-mono">
              01
            </Badge>
            <h2 id="seats-title" className="mt-3 text-display">
              Seats are waiting, just not always where everyone applies.
            </h2>
            <p className={BODY}>
              Each filled seat here is a taken place; the green one could be yours.{" "}
              <NewTabLink href="https://edugist.org/jamb-nigerian-universities-leave-over-700000-admission-slots-unfilled-in-2026/">Source: Edugist</NewTabLink>
            </p>
          </div>
          <div className="lg:col-span-5 lg:col-start-1 lg:row-start-1">
            <SeatMap caption={EMPTY_PLACES} />
          </div>
        </section>

        <section aria-labelledby="jamb-title" className="py-12 sm:py-24">
          <Badge aria-hidden variant="muted" className="font-mono">
            02
          </Badge>
          <h2 id="jamb-title" className="mt-3 text-display">
            What JAMB’s new check doesn’t cover
          </h2>
          <p className={BODY}>
            For UTME 2027, JAMB’s registration tool stops wrong subject combinations. It doesn’t check your O’level results. SeatDey also checks your
            O’level credits and sittings, results you’re still awaiting, and each university’s Post-UTME minimum where one is published, then finds
            other courses your results fit.{" "}
            <NewTabLink href="https://edutimesafrica.com/2027-utme-jamb-introduces-tool-to-check-subject-combinations/">Source: EduTimes Africa</NewTabLink>
            {" · "}
            <NewTabLink href="https://tribuneonlineng.com/jamb-introduces-enhanced-tool-to-prevent-wrong-utme-subject-combinations/">Tribune</NewTabLink>
          </p>
        </section>

        <section aria-labelledby="how-title" className="py-12 sm:py-24">
          <Badge aria-hidden variant="muted" className="font-mono">
            03
          </Badge>
          <h2 id="how-title" className="mt-3 text-display">
            How it works
          </h2>
          <ol className="mt-6 grid gap-4 sm:mt-8 sm:grid-cols-3">
            {[
              ["Tell us your course and UTME subjects", "Pick the course first, so every next step shows what it needs."],
              ["Add your O'level grades", "WAEC, NECO or NABTEB, one or two sittings, or results you're still awaiting."],
              ["See what fits, and why", "Each rule links to the official source we read, with the date. If it doesn't fit, we show what you can still change."],
            ].map(([title, body], i) => (
              <li key={title} className="rounded-card border bg-card p-5">
                <Badge variant="primary" className="font-mono">
                  {i + 1}
                </Badge>
                <h3 className="mt-3 text-base font-medium">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="limits-title" className="py-12 sm:py-24">
          <Badge aria-hidden variant="muted" className="font-mono">
            04
          </Badge>
          <h2 id="limits-title" className="mt-3 text-display">
            What SeatDey does not do
          </h2>
          <ul className="mt-6 grid gap-x-8 gap-y-4 rounded-card border bg-card p-5 sm:mt-8 sm:grid-cols-2 sm:p-6">
            {DOES_NOT.map((line) => (
              <li key={line} className="flex items-start gap-3">
                <Ban aria-hidden className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="cover-title" className="py-12 sm:py-24">
          <Badge aria-hidden variant="muted" className="font-mono">
            05
          </Badge>
          <h2 id="cover-title" className="mt-3 text-display">
            What we cover
          </h2>
          <p className={BODY}>
            {covered.length} courses at {data.institutions.length} institutions, checked against official sources. {verified} are confirmed by two
            official sources; the rest are marked “One source” or “Sources disagree”. Anything else gets “Can&apos;t tell”.{" "}
            <Link href="/sources" className={LINK}>
              See sources and coverage
            </Link>
          </p>
          <p className={BODY}>
            SeatDey is tested against {checks.total} admission cases with known answers and {parse.total} message-reading checks. Latest run, {ranOn}:{" "}
            {passing}. <NewTabLink href={EVAL_EVIDENCE.reportUrl}>See the test report</NewTabLink>
          </p>
        </section>

        <section id="faq" aria-labelledby="faq-title" className="scroll-mt-20 py-12 sm:py-24">
          <Badge aria-hidden variant="muted" className="font-mono">
            06
          </Badge>
          <h2 id="faq-title" className="mt-3 text-display">
            Questions
          </h2>
          <div className="mt-6 max-w-3xl">
            <Faq />
          </div>
        </section>
      </div>
    </div>
  );
}
