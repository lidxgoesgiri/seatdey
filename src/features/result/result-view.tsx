"use client";

import { ArrowRight, Info, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { Outcome, Reason } from "@/contracts";
import { HandMark } from "@/components/site/hand-mark";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { checkProfile, type Dataset } from "@/engine";
import { demandPerPlace, findProgramme, requirementStatus, STATUS_MEANING } from "@/lib/catalog";
import { decodeShare, encodeShare } from "@/lib/share";
import { cn } from "@/lib/utils";
import { AREA_TITLE, fitsNote, formatDay, nextStep, outcomeCopy, reasonCounts } from "./copy";
import { CutoffRangeBar } from "./cutoff-range-bar";
import { ProfileSummary } from "./profile-summary";
import { ReasonRow } from "./reason-row";
import { ShareActions } from "./share-actions";
import { StatusBadge } from "./status-badge";
import { StatusLegend } from "./status-legend";
import { OUTCOME_STATUS, VerdictGlyph } from "./verdict-glyph";

const subscribe = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange);
  window.addEventListener("popstate", onChange);
  return () => {
    window.removeEventListener("hashchange", onChange);
    window.removeEventListener("popstate", onChange);
  };
};

// The outcome tints a flat card (a bar, the glyph's tile, the hand-drawn bracket); "Can't tell" is dashed instead, so it never looks judged.
const TONE: Record<Outcome, { card: string; tile: string; mark: string }> = {
  FITS: { card: "before:bg-fits-glyph", tile: "bg-fits-bg", mark: "text-fits-glyph" },
  AT_RISK: { card: "before:bg-risk-glyph", tile: "bg-risk-bg", mark: "text-risk-glyph" },
  DOES_NOT_FIT: { card: "before:bg-fail-glyph", tile: "bg-fail-bg", mark: "text-fail-glyph" },
  CANT_TELL: { card: "border-2 border-dashed border-unknown-glyph", tile: "bg-unknown-bg", mark: "text-unknown-glyph" },
};

const CARD = "rounded-card border bg-card p-6";

const AREA_ORDER: Reason["area"][] = ["utme", "olevel", "score", "consideration", "conflict"];

// Alternatives never include "Does not fit"; the other outcomes stay apart, so an unchecked course never reads as a fit.
const ALT_GROUPS: { outcome: Outcome; title: string }[] = [
  { outcome: "FITS", title: "You meet the published minimums" },
  { outcome: "AT_RISK", title: "You might fit: check these first" },
  { outcome: "CANT_TELL", title: "Can't tell yet: no verified requirements" },
];
const STATUS_ORDER: Reason["status"][] = ["fail", "risk", "unknown", "pass", "info"];

export function ResultView({ data }: { data: Dataset }) {
  // The profile lives only in the URL fragment, which the server never sees. Render a skeleton until the client reads it.
  const href = useSyncExternalStore(subscribe, () => window.location.href, () => null);
  const fragment = href === null ? null : decodeShare(new URL(href).hash);
  const result = fragment && checkProfile(fragment.profile, data, { asOf: new Date().toISOString().slice(0, 10) });
  // Stays mounted from skeleton to result so screen readers announce the verdict once it appears.
  const announcement = result ? `${outcomeCopy(result.verdict.outcome, result.verdict.reasons).label}. ${reasonCounts(result.verdict.reasons)}.` : "";
  return (
    <>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {href === null ? <ResultSkeleton /> : fragment && result ? <Result data={data} href={href} fragment={fragment} result={result} /> : <BrokenLink />}
    </>
  );
}

function Result({
  data,
  href,
  fragment,
  result,
}: {
  data: Dataset;
  href: string;
  fragment: NonNullable<ReturnType<typeof decodeShare>>;
  result: ReturnType<typeof checkProfile>;
}) {
  // A /r#… link has no element to scroll to, so Next keeps the old scroll position; the verdict must come first.
  // Block body on purpose: newer Chrome returns a Promise from scrollTo, which React would call as the cleanup.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [href]);
  // Keyed by href, so opening another result starts again on the first tab, collapsed.
  const [expandedFor, setExpandedFor] = useState<string | null>(null);
  const [tabFor, setTabFor] = useState<{ href: string; value: string } | null>(null);
  const url = new URL(href);

  const { verdict, alternatives } = result;
  const groups = ALT_GROUPS.map((g) => ({ ...g, items: alternatives.filter((a) => a.outcome === g.outcome) })).filter((g) => g.items.length);
  const tab = tabFor?.href === href ? tabFor.value : groups[0]?.outcome;
  const found = findProgramme(data, verdict.programmeId);
  const { label, line } = outcomeCopy(verdict.outcome, verdict.reasons);
  const tone = TONE[verdict.outcome];
  const shared = url.searchParams.get("s") === "1";
  const hash = `#${encodeShare(fragment)}`;
  const shareUrl = `${url.origin}/r?s=1${hash}`;
  const courseName = found ? `${found.programme.name}, ${found.institution.shortName}` : verdict.programmeId;
  const actions = verdict.reasons.filter((r) => r.status === "fail" || r.status === "risk" || r.status === "unknown");
  const othersFit = alternatives.some((a) => a.outcome === "FITS" || a.outcome === "AT_RISK");
  const read = found?.programme.requirement?.utme.source.accessed;
  const ruleStatus = requirementStatus(found?.programme.requirement ?? null);
  // The banner speaks for the whole check: Verified subject rules beside a one-source Post-UTME minimum still rest on one source.
  const status = ruleStatus === "Verified" && verdict.reasons.some((r) => r.code === "VERIFY_SOURCE") ? "One source" : ruleStatus;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:grid lg:grid-cols-12 lg:gap-10">
      <div className="space-y-6 lg:col-span-8 lg:col-start-5 lg:row-start-1">
        {(shared || fragment.dataVersion !== data.dataVersion || fragment.demoId) && (
          <div className="space-y-3">
            {fragment.demoId && (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Badge variant="risk" className="font-mono">Demo</Badge> Sample profile, not a real person.
              </p>
            )}
            {/* Notes, not alerts: they arrive with the page, and an assertive alert would talk over the polite verdict announcement. */}
            {shared && !fragment.demoId && (
              <Alert role="note">
                <Info aria-hidden />
                <AlertTitle>Shared result</AlertTitle>
                <AlertDescription>
                  Someone shared their check with you.{" "}
                  <Link href="/check" className="font-medium text-primary underline underline-offset-4">
                    Check your own
                  </Link>
                </AlertDescription>
              </Alert>
            )}
            {fragment.dataVersion !== data.dataVersion && (
              <Alert variant="risk" role="note">
                <TriangleAlert aria-hidden />
                <AlertTitle>Requirements changed since this link was made</AlertTitle>
                <AlertDescription>This page uses today&apos;s data.</AlertDescription>
              </Alert>
            )}
          </div>
        )}

        <section
          aria-labelledby="verdict-title"
          className={cn(
            "relative overflow-hidden rounded-card border bg-card p-6 animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-(--dur-calm) ease-out before:absolute before:inset-y-0 before:left-0 before:w-1 sm:p-8",
            tone.card,
          )}
        >
          <div className="flex items-start gap-4">
            <span className={cn("grid size-12 shrink-0 place-items-center rounded-inset sm:size-14", tone.tile)}>
              <VerdictGlyph status={OUTCOME_STATUS[verdict.outcome]} className="size-8 sm:size-9" label={label} />
            </span>
            <div className="min-w-0">
              <h1 id="verdict-title" className="text-display">
                <HandMark kind="bracket" markClassName={tone.mark} delayMs={240}>
                  {label}
                </HandMark>
              </h1>
              <p className="mt-2 text-muted-foreground">{line}</p>
            </div>
          </div>
          {/* No part breaks inside itself, and the no-break space keeps each "·" at the end of its line. */}
          <p className="mt-6 font-mono text-xs text-muted-foreground">
            {courseName}
            {found?.programme.requirement && (
              <>
                &nbsp;· <span className="whitespace-nowrap">UTME {found.programme.requirement.cycle}</span>
              </>
            )}
            {read && (
              <>
                &nbsp;· <span className="whitespace-nowrap">read {formatDay(read)}</span>
              </>
            )}
          </p>
          <p className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm text-muted-foreground">
            <StatusBadge status={status} />
            {STATUS_MEANING[status]}
          </p>
          {verdict.outcome === "FITS" && <p className="mt-2 text-sm font-medium">{fitsNote(verdict.reasons)}</p>}
          {/* The host makes a screenshot of this card say where it came from. */}
          <p className="mt-6 border-t pt-4 font-mono text-xs text-muted-foreground">Checked on {url.host}</p>
        </section>

        <div>
          <p className="text-sm text-muted-foreground">{reasonCounts(verdict.reasons)}</p>
          <details className="mt-1 text-sm">
            <summary className="inline-flex min-h-11 cursor-pointer items-center font-medium text-primary">What “{status}” and the other labels mean</summary>
            <StatusLegend className="mt-2" />
          </details>
        </div>

        {actions.length > 0 && (
          <section aria-labelledby="next-title" className={CARD}>
            <h2 id="next-title" className="text-title">
              What you can do now
            </h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 marker:text-muted-foreground">
              {actions.map((r) => (
                <li key={r.code + r.text}>{nextStep(r, fragment.profile.utme.combination, found?.programme.requirement?.utme, othersFit)}</li>
              ))}
            </ul>
            {verdict.outcome === "CANT_TELL" && (
              <a href="https://ibass.jamb.gov.ng" target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-11 items-center font-medium text-primary underline-offset-4 hover:underline">
                Check this course on JAMB IBASS<span className="sr-only"> (opens in new tab)</span>
              </a>
            )}
          </section>
        )}

        <section aria-labelledby="checked-title" className={CARD}>
          <h2 id="checked-title" className="text-title">
            What we checked
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">Each line compares your answers with a published rule. No AI decides this result.</p>
          {AREA_ORDER.map((area) => {
            const rows = verdict.reasons
              .filter((r) => r.area === area)
              .sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status));
            if (!rows.length) return null;
            return (
              <div key={area} className="mt-5">
                <h3 className="text-subheading">{AREA_TITLE[area]}</h3>
                <ul className="divide-y divide-border">
                  {rows.map((r, i) => (
                    <ReasonRow key={r.code + r.text} reason={r} index={i} />
                  ))}
                </ul>
              </div>
            );
          })}
        </section>

        {verdict.score && found?.programme.requirement && (
          <section aria-labelledby="score-title" className={CARD}>
            <h2 id="score-title" className="text-title">
              Score and cut-off
            </h2>
            <div className="mt-4">
              <CutoffRangeBar
                score={verdict.score}
                utmeScore={fragment.profile.utme.score}
                institution={found.institution.shortName}
                cycle={found.programme.requirement.cycle}
              />
            </div>
          </section>
        )}

        <section aria-labelledby="alt-title" className={CARD}>
          <h2 id="alt-title" className="text-title">
            Other courses for your results
          </h2>
          {groups.length ? (
            // One tab per outcome, best first, so nothing unchecked ever sits beside a fit; the counts show the whole picture at once.
            <Tabs value={tab} onValueChange={(value) => setTabFor({ href, value })} className="mt-4">
              {/* Phones wrap the tabs instead of scrolling them, so every label and count stays in view from 320px. */}
              <TabsList aria-label="Other courses by result" className="w-full flex-wrap justify-start sm:w-fit">
                {groups.map(({ outcome, items }) => (
                  <TabsTrigger key={outcome} value={outcome} className="flex-auto gap-2 px-3 text-[0.9375rem] sm:flex-none">
                    <span aria-hidden>
                      <VerdictGlyph status={OUTCOME_STATUS[outcome]} className="size-4" />
                    </span>
                    {outcomeCopy(outcome, []).label}
                    <span className="rounded-full border px-1.5 font-mono text-xs tabular-nums">{items.length}</span>
                  </TabsTrigger>
                ))}
              </TabsList>
              {groups.map(({ outcome, title, items }) => {
                const key = `${href}|${outcome}`;
                const showAll = expandedFor === key;
                return (
                  <TabsContent key={outcome} value={outcome} className="mt-2 text-base">
                    <p className="text-muted-foreground">
                      {outcome === "FITS" && fragment.profile.utme.score === undefined ? "Your subjects and grades meet the published minimums." : `${title}.`}
                    </p>
                    <ul id="alt-list" className="mt-4 grid gap-3 sm:grid-cols-2">
                      {(showAll ? items : items.slice(0, 6)).map((a) => {
                        const alt = findProgramme(data, a.programmeId);
                        const demand = alt && demandPerPlace(data, alt.programme.fieldId);
                        // The ratio is JAMB's figure for the whole field across the country, so the chip names both.
                        const where = alt?.field?.name ? `${alt.field.name}, nationwide` : "nationwide";
                        const altHash = `#${encodeShare({ ...fragment, profile: { ...fragment.profile, target: { programmeId: a.programmeId } } })}`;
                        return (
                          <li key={a.programmeId}>
                            {/* A plain link on purpose: the browser's own #-navigation fires hashchange, which this view listens for; next/link's pushState fires nothing. */}
                            <a
                              href={`/r${altHash}`}
                              className="group/alt flex h-full items-start gap-3 rounded-card border bg-card p-4 transition-[background-color,border-color,transform] duration-(--dur-fast) ease-out hover:border-input hover:bg-background active:scale-[0.99]"
                            >
                              <VerdictGlyph status={OUTCOME_STATUS[a.outcome]} className="mt-0.5" />
                              <span className="min-w-0 flex-1">
                                <span className="block font-medium">{alt?.programme.name ?? a.programmeId}</span>
                                <span className="block text-sm text-muted-foreground">{alt?.institution.name}</span>
                                <span className="mt-1 block text-sm">{a.why}</span>
                                <Badge variant="muted" className="mt-2 whitespace-normal rounded-inset text-left">
                                  {demand ? `${demand.ratio.toFixed(1)} applicants per place · ${where} (${demand.cycle})` : "Demand unknown"}
                                </Badge>
                              </span>
                              <ArrowRight
                                aria-hidden
                                className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform duration-(--dur-fast) ease-out group-hover/alt:translate-x-0.5 group-hover/alt:text-primary"
                              />
                            </a>
                          </li>
                        );
                      })}
                    </ul>
                    {items.length > 6 && (
                      <Button variant="secondary" size="touch" className="mt-4" aria-controls="alt-list" aria-expanded={showAll} onClick={() => setExpandedFor(showAll ? null : key)}>
                        {showAll ? "Show fewer" : `Show all ${items.length}`}
                      </Button>
                    )}
                  </TabsContent>
                );
              })}
            </Tabs>
          ) : (
            <p className="mt-3 text-muted-foreground">
              No other course we cover fits this profile yet.{" "}
              <Link href="/sources" className="font-medium text-primary underline-offset-4 hover:underline">
                See what we cover
              </Link>
            </p>
          )}
        </section>

        <Alert role="note">
          <Info aria-hidden />
          <AlertDescription>
            SeatDey checks published minimums. It is not an admission offer. Post-UTME screening, catchment and quotas are not included. Always confirm on{" "}
            <a href="https://ibass.jamb.gov.ng" target="_blank" rel="noreferrer" className="font-medium text-primary underline underline-offset-4">
              JAMB IBASS<span className="sr-only"> (opens in new tab)</span>
            </a>
            .
          </AlertDescription>
        </Alert>

        <div className="flex flex-wrap items-center gap-3">
          <ShareActions url={shareUrl} message={`I checked ${courseName} on SeatDey: ${label}. See why:`} />
          <Link href={`/check?step=1${hash}`} className="inline-flex min-h-11 items-center px-2 font-medium text-primary underline-offset-4 hover:underline">
            Check another course
          </Link>
        </div>
      </div>

      <aside className="mt-6 lg:sticky lg:top-20 lg:col-span-4 lg:col-start-1 lg:row-start-1 lg:mt-0 lg:self-start">
        <ProfileSummary profile={fragment.profile} course={courseName} hash={hash} />
      </aside>
    </div>
  );
}

function ResultSkeleton() {
  // Same frame as the result, so the page doesn't jump when the verdict replaces it.
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:grid lg:grid-cols-12 lg:gap-10" aria-busy="true" aria-label="Loading your check">
      <div className="space-y-6 lg:col-span-8 lg:col-start-5 lg:row-start-1">
        <Skeleton className="h-56 w-full rounded-card" />
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="h-40 w-full rounded-card" />
      </div>
      <Skeleton className="hidden h-72 rounded-card lg:col-span-4 lg:col-start-1 lg:row-start-1 lg:block" />
    </div>
  );
}

function BrokenLink() {
  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <div className="rounded-card border bg-card p-8 text-center">
        <h1 className="text-title">This link is broken or incomplete.</h1>
        <p className="mt-2 text-muted-foreground">It may have been cut short when it was shared.</p>
        <Button asChild size="touch" className="mt-6 px-5">
          <Link href="/check">Check my course</Link>
        </Button>
      </div>
    </div>
  );
}
