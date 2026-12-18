"use client";

import { ArrowRight, Info, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { Outcome, Reason } from "@/contracts";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { HoverEffect } from "@/components/ui/card-hover-effect";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { checkProfile, type Dataset } from "@/engine";
import { demandPerPlace, findProgramme, requirementStatus, STATUS_MEANING } from "@/lib/catalog";
import { decodeShare, encodeShare } from "@/lib/share";
import { cn } from "@/lib/utils";
import { AREA_TITLE, fitsNote, nextStep, outcomeCopy, reasonCounts } from "./copy";
import { CutoffRangeBar } from "./cutoff-range-bar";
import { ProfileSummary } from "./profile-summary";
import { ReasonRow } from "./reason-row";
import { ShareActions } from "./share-actions";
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

const TONE: Record<Outcome, string> = {
  FITS: "bg-fits-bg text-fits",
  AT_RISK: "bg-risk-bg text-risk",
  DOES_NOT_FIT: "bg-fail-bg text-fail",
  CANT_TELL: "bg-unknown-bg text-unknown border-2 border-dashed border-unknown-glyph",
};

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
  const shared = url.searchParams.get("s") === "1";
  const hash = `#${encodeShare(fragment)}`;
  const shareUrl = `${url.origin}/r?s=1${hash}`;
  const courseName = found ? `${found.programme.name}, ${found.institution.shortName}` : verdict.programmeId;
  const actions = verdict.reasons.filter((r) => r.status === "fail" || r.status === "risk" || r.status === "unknown");
  const read = found?.programme.requirement?.utme.source.accessed;
  const status = requirementStatus(found?.programme.requirement ?? null);

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-6 sm:px-6 lg:grid lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-10">
      <div className="space-y-8 lg:col-span-8 lg:col-start-5 lg:row-start-1">
        {(shared || fragment.dataVersion !== data.dataVersion || fragment.demoId) && (
          <div className="space-y-3">
            {fragment.demoId && (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Badge variant="outline">Demo</Badge> Sample profile, not a real person.
              </p>
            )}
            {shared && !fragment.demoId && (
              <Alert>
                <Info aria-hidden />
                <AlertTitle>Shared result</AlertTitle>
                <AlertDescription>
                  Someone shared their check with you.{" "}
                  <Link href="/check" className="font-semibold text-primary underline underline-offset-4">
                    Check your own
                  </Link>
                </AlertDescription>
              </Alert>
            )}
            {fragment.dataVersion !== data.dataVersion && (
              <Alert className="border-risk-glyph/40 bg-risk-bg text-risk">
                <TriangleAlert aria-hidden />
                <AlertTitle>Requirements changed since this link was made</AlertTitle>
                <AlertDescription className="text-risk">This page uses today&apos;s data.</AlertDescription>
              </Alert>
            )}
          </div>
        )}

        <section
          aria-labelledby="verdict-title"
          className={cn("rounded-2xl p-5 animate-in fade-in slide-in-from-bottom-2 sm:p-6", TONE[verdict.outcome])}
          style={{ animationDuration: "var(--dur-slow)" }}
        >
          <div className="flex items-start gap-4">
            <VerdictGlyph status={OUTCOME_STATUS[verdict.outcome]} className="size-10" label={label} />
            <div>
              <h1 id="verdict-title" className="text-title">
                {label}
              </h1>
              <p className="mt-1 text-foreground">{line}</p>
            </div>
          </div>
          <p className="mt-4 font-mono text-sm text-foreground/80">
            {courseName}
            {found?.programme.requirement && ` · UTME ${found.programme.requirement.cycle}`}
            {read && ` · read ${read}`}
          </p>
          <p className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm text-foreground">
            <Badge variant="outline" className="bg-card">
              {status}
            </Badge>
            {STATUS_MEANING[status]}
          </p>
          {verdict.outcome === "FITS" && <p className="mt-2 text-sm font-semibold text-foreground">{fitsNote(verdict.reasons)}</p>}
        </section>

        <div>
          <p className="text-sm text-muted-foreground">{reasonCounts(verdict.reasons)}</p>
          <details className="mt-1 text-sm">
            <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-primary">What “{status}” and the other labels mean</summary>
            <StatusLegend className="mt-2" />
          </details>
        </div>

        {actions.length > 0 && (
          <section aria-labelledby="next-title" className="rounded-xl border border-border bg-card p-5">
            <h2 id="next-title" className="text-heading">
              What you can do now
            </h2>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              {actions.map((r) => (
                <li key={r.code + r.text}>{nextStep(r)}</li>
              ))}
            </ul>
            {verdict.outcome === "CANT_TELL" && (
              <a href="https://ibass.jamb.gov.ng" target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-11 items-center font-semibold text-primary underline-offset-4 hover:underline">
                Check this course on JAMB IBASS<span className="sr-only"> (opens in new tab)</span>
              </a>
            )}
          </section>
        )}

        <section aria-labelledby="checked-title">
          <h2 id="checked-title" className="text-heading">
            What we checked
          </h2>
          {AREA_ORDER.map((area) => {
            const rows = verdict.reasons
              .filter((r) => r.area === area)
              .sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status));
            if (!rows.length) return null;
            return (
              <div key={area} className="mt-4">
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
          <section aria-labelledby="score-title">
            <h2 id="score-title" className="text-heading">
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

        <section aria-labelledby="alt-title">
          <h2 id="alt-title" className="text-heading">
            Other courses for your results
          </h2>
          {groups.length ? (
            // One tab per outcome, best first, so nothing unchecked ever sits beside a fit; the counts show the whole picture at once.
            <Tabs value={tab} onValueChange={(value) => setTabFor({ href, value })} className="mt-3">
              <TabsList aria-label="Other courses by result" className="w-full justify-start overflow-x-auto overflow-y-hidden group-data-horizontal/tabs:h-auto sm:w-fit">
                {groups.map(({ outcome, items }) => (
                  <TabsTrigger
                    key={outcome}
                    value={outcome}
                    className="h-auto min-h-11 flex-none gap-2 px-3 text-[0.9375rem] font-semibold text-muted-foreground"
                  >
                    <span aria-hidden>
                      <VerdictGlyph status={OUTCOME_STATUS[outcome]} className="size-4" />
                    </span>
                    {outcomeCopy(outcome, []).label}
                    <span className="rounded-full border border-border px-1.5 font-mono text-xs">{items.length}</span>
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
                    <HoverEffect
                      id="alt-list"
                      className="mt-4"
                      items={showAll ? items : items.slice(0, 6)}
                      itemKey={(a) => a.programmeId}
                      renderItem={(a) => {
                        const alt = findProgramme(data, a.programmeId);
                        const demand = alt && demandPerPlace(data, alt.programme.fieldId);
                        const altHash = `#${encodeShare({ ...fragment, profile: { ...fragment.profile, target: { programmeId: a.programmeId } } })}`;
                        return (
                          // A plain link on purpose: the browser's own #-navigation fires hashchange, which this view listens for; next/link's pushState fires nothing.
                          <a
                            href={`/r${altHash}`}
                            className="group/alt flex h-full items-start gap-3 rounded-xl border border-border bg-card p-4 transition-[border-color,transform] duration-(--dur-fast) hover:border-input active:scale-[0.99]"
                          >
                            <VerdictGlyph status={OUTCOME_STATUS[a.outcome]} className="mt-0.5" />
                            <span className="min-w-0 flex-1">
                              <span className="block font-semibold">{alt?.programme.name ?? a.programmeId}</span>
                              <span className="block text-sm text-muted-foreground">{alt?.institution.name}</span>
                              <span className="mt-1 block text-sm">{a.why}</span>
                              <span className="mt-2 inline-block rounded-full bg-muted px-2 py-0.5 text-xs font-semibold">
                                {demand ? `${demand.ratio.toFixed(1)} applicants per place (${demand.cycle})` : "Demand unknown"}
                              </span>
                            </span>
                            <ArrowRight
                              aria-hidden
                              className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform duration-(--dur-fast) ease-move group-hover/alt:translate-x-0.5 group-hover/alt:text-primary"
                            />
                          </a>
                        );
                      }}
                    />
                    {items.length > 6 && (
                      <Button variant="outline" size="touch" className="mt-4" aria-controls="alt-list" aria-expanded={showAll} onClick={() => setExpandedFor(showAll ? null : key)}>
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
              <Link href="/sources" className="font-semibold text-primary underline-offset-4 hover:underline">
                See what we cover
              </Link>
            </p>
          )}
        </section>

        <Alert>
          <Info aria-hidden />
          <AlertDescription>
            SeatDey checks published minimums. It is not an admission offer. Post-UTME screening, catchment and quotas are not included. Always confirm on{" "}
            <a href="https://ibass.jamb.gov.ng" target="_blank" rel="noreferrer" className="font-semibold text-primary underline underline-offset-4">
              JAMB IBASS<span className="sr-only"> (opens in new tab)</span>
            </a>
            .
          </AlertDescription>
        </Alert>

        <div className="flex flex-wrap items-center gap-3">
          <ShareActions url={shareUrl} message={`I checked ${courseName} on SeatDey: ${label}. See why:`} />
          <Link href={`/check?step=1${hash}`} className="inline-flex min-h-11 items-center px-2 font-semibold text-primary underline-offset-4 hover:underline">
            Check another course
          </Link>
        </div>
      </div>

      <aside className="mt-8 lg:sticky lg:top-6 lg:col-span-4 lg:col-start-1 lg:row-start-1 lg:mt-0 lg:self-start">
        <ProfileSummary profile={fragment.profile} course={courseName} hash={hash} />
      </aside>
    </div>
  );
}

function ResultSkeleton() {
  return (
    <div className="mx-auto max-w-[760px] space-y-4 px-4 py-6" aria-busy="true" aria-label="Loading your check">
      <Skeleton className="h-32 w-full rounded-2xl" />
      <Skeleton className="h-6 w-3/4" />
      <Skeleton className="h-24 w-full rounded-xl" />
    </div>
  );
}

function BrokenLink() {
  return (
    <div className="mx-auto max-w-[680px] px-4 py-16 text-center">
      <h1 className="text-title">This link is broken or incomplete.</h1>
      <p className="mt-2 text-muted-foreground">It may have been cut short when it was shared.</p>
      <Button asChild size="touch" className="mt-6 px-5">
        <Link href="/check">Check my course</Link>
      </Button>
    </div>
  );
}
