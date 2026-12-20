"use client";

import { Ban } from "lucide-react";
import Link from "next/link";
import { useApp } from "@/components/providers";
import { RoughMark } from "@/components/site/rough-mark";
import { Faq } from "@/features/landing/faq";
import { LINK, Marked, markedParts, NewTabLink, SECTION, SectionHead, withSlot } from "@/features/landing/section";
import { formatTemplate } from "@/i18n";
import { cn } from "@/lib/utils";

// Desktop sets the right column's first line level with the heading, under the kicker.
const BESIDE_HEAD = "lg:col-span-7 lg:pt-9";

/** Section 02: what JAMB's new subject-combination tool leaves out. */
export function JambSection() {
  const { t } = useApp();
  const j = t.landing.jamb;
  return (
    <section aria-labelledby="jamb-title" className={SECTION}>
      <SectionHead id="jamb-title" kicker="02" parts={[{ text: j.title }]} className="lg:col-span-5" />
      <p className={cn(BESIDE_HEAD, "text-lead text-muted-foreground")}>
        <Marked text={j.body} kind="circle" tone="risk" className="mx-1" />{" "}
        <NewTabLink href="https://edutimesafrica.com/2027-utme-jamb-introduces-tool-to-check-subject-combinations/">{j.sourceEduTimes}</NewTabLink>
        {" · "}
        <NewTabLink href="https://tribuneonlineng.com/jamb-introduces-enhanced-tool-to-prevent-wrong-utme-subject-combinations/">{j.sourceTribune}</NewTabLink>
      </p>
    </section>
  );
}

/** Section 04: the limits, full width so the six lines sit in three columns on desktop. */
export function LimitsSection() {
  const { t } = useApp();
  const l = t.landing.limits;
  return (
    <section aria-labelledby="limits-title" className="py-12 sm:py-24">
      <SectionHead id="limits-title" kicker="04" parts={markedParts(l.title, { kind: "underline", tone: "fail" })} className="max-w-3xl" />
      <ul className="mt-6 grid gap-x-8 gap-y-4 rounded-card border bg-card p-5 sm:mt-8 sm:grid-cols-2 sm:p-6 lg:grid-cols-3 lg:p-8">
        {l.lines.map((line, i) => (
          <li key={i} className="flex items-start gap-3">
            <Ban aria-hidden className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
            <span>{line}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export type CoverFacts = {
  courses: number;
  institutions: number;
  verified: number;
  checks: number;
  parse: number;
  ranOn: string;
  passed: number;
  total: number;
  reportUrl: string;
};

/** Section 05: coverage and the test run, every number computed on the server from the data and the eval evidence. */
export function CoverSection({ facts }: { facts: CoverFacts }) {
  const { t } = useApp();
  const c = t.landing.cover;
  const passing = facts.passed === facts.total ? c.allPassing : formatTemplate(c.somePassing, { passed: facts.passed, total: facts.total });
  return (
    <section aria-labelledby="cover-title" className={SECTION}>
      <SectionHead id="cover-title" kicker="05" parts={[{ text: c.title }]} className="lg:col-span-5" />
      <div className={cn(BESIDE_HEAD, "grid gap-4 text-lead text-muted-foreground")}>
        <p>
          {withSlot(
            c.coverage,
            "verified",
            <RoughMark kind="box" tone="primary" className="mx-1">
              {facts.verified}
            </RoughMark>,
            { courses: facts.courses, institutions: facts.institutions },
          )}{" "}
          <Link href="/sources" className={LINK}>
            {c.sourcesLink}
          </Link>
        </p>
        <p>
          <Marked text={c.tests} kind="highlight" tone="accent" vars={{ checks: facts.checks, parse: facts.parse, date: facts.ranOn, passing }} />{" "}
          <NewTabLink href={facts.reportUrl}>{c.report}</NewTabLink>
        </p>
      </div>
    </section>
  );
}

/** Section 06. `llm` names the AI provider configured for this build, if any; the privacy answer depends on it. */
export function FaqSection({ llm }: { llm: string | null }) {
  const { t } = useApp();
  return (
    <section id="faq" aria-labelledby="faq-title" className={cn(SECTION, "scroll-mt-20")}>
      <SectionHead id="faq-title" kicker="06" parts={[{ text: t.landing.faq.title }]} className="lg:col-span-5" />
      <div className={BESIDE_HEAD}>
        <Faq llm={llm} />
      </div>
    </section>
  );
}
