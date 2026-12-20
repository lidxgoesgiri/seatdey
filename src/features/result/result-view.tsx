"use client";

import { ArrowRight, Info, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { Outcome, Reason } from "@/contracts";
import { useApp } from "@/components/providers";
import { Reveal } from "@/components/site/reveal";
import { RoughMark, type MarkTone } from "@/components/site/rough-mark";
import { ScrambleText } from "@/components/site/scramble-text";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { checkProfile, type Dataset } from "@/engine";
import { formatTemplate } from "@/i18n";
import { demandPerPlace, findProgramme, requirementStatus } from "@/lib/catalog";
import { decodeShare, encodeShare } from "@/lib/share";
import { cn } from "@/lib/utils";
import { engineText, fitsNote, formatDay, nextStepParts, outcomeCopy, reasonCounts, splitTemplate } from "./copy";
import { CutoffRangeBar } from "./cutoff-range-bar";
import { ProfileSummary } from "./profile-summary";
import { ReasonRow } from "./reason-row";
import { ShareActions } from "./share-actions";
import { StatusBadge } from "./status-badge";
import { StatusLegend } from "./status-legend";
import { STATUS_TONE } from "./status-tone";
import { OUTCOME_STATUS, VerdictGlyph, type GlyphStatus } from "./verdict-glyph";

const subscribe = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange);
  window.addEventListener("popstate", onChange);
  return () => {
    window.removeEventListener("hashchange", onChange);
    window.removeEventListener("popstate", onChange);
  };
};

// The outcome tints a flat card (a bar, the glyph's tile, the hand-drawn bracket); "Can't tell" is dashed instead, so it never looks judged.
const TONE: Record<Outcome, { card: string; tile: string }> = {
  FITS: { card: "before:bg-fits-glyph", tile: "bg-fits-bg" },
  AT_RISK: { card: "before:bg-risk-glyph", tile: "bg-risk-bg" },
  DOES_NOT_FIT: { card: "before:bg-fail-glyph", tile: "bg-fail-bg" },
  CANT_TELL: { card: "border-2 border-dashed border-unknown-glyph", tile: "bg-unknown-bg" },
};
// A hand-drawn mark takes the colour of the status it points at.
const MARK_TONE: Record<GlyphStatus, MarkTone> = { pass: "fits", risk: "risk", fail: "fail", unknown: "unknown", info: "primary" };

const CARD = "rounded-card border bg-card p-6";

const AREA_ORDER: Reason["area"][] = ["utme", "olevel", "score", "consideration", "conflict"];

// Alternatives never include "Does not fit"; the other outcomes stay apart, so an unchecked course never reads as a fit.
const ALT_OUTCOMES = ["FITS", "AT_RISK", "CANT_TELL"] as const;
const STATUS_ORDER: Reason["status"][] = ["fail", "risk", "unknown", "pass", "info"];
// Each card rises in the first time <Reveal> sees it, so the list cascades as it scrolls in; a card is only hidden once
// Reveal arms it (JS on, motion allowed). Per card, not per list: a long list after "Show all" could never be 40% on screen.
const CARD_REVEAL = "h-full fill-mode-both duration-(--dur-base) ease-out fade-in slide-in-from-bottom-2 motion-safe:data-[reveal=armed]:opacity-0 data-[reveal=in]:animate-in";

export function ResultView({ data }: { data: Dataset }) {
  const { t } = useApp();
  // The profile lives only in the URL fragment, which the server never sees. Render a skeleton until the client reads it.
  const href = useSyncExternalStore(subscribe, () => window.location.href, () => null);
  const fragment = href === null ? null : decodeShare(new URL(href).hash);
  const result = fragment && checkProfile(fragment.profile, data, { asOf: new Date().toISOString().slice(0, 10) });
  // Stays mounted from skeleton to result so screen readers announce the verdict once it appears.
  const announcement = result
    ? formatTemplate(t.result.announce, { label: t.common.verdict[result.verdict.outcome], counts: reasonCounts(result.verdict.reasons, t) })
    : "";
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
  const { t } = useApp();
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
  const groups = ALT_OUTCOMES.map((outcome) => ({ outcome, items: alternatives.filter((a) => a.outcome === outcome) })).filter((g) => g.items.length);
  const tab = tabFor?.href === href ? tabFor.value : groups[0]?.outcome;
  const found = findProgramme(data, verdict.programmeId);
  const { label, line } = outcomeCopy(verdict.outcome, verdict.reasons, t);
  const tone = TONE[verdict.outcome];
  const shared = url.searchParams.get("s") === "1";
  const hash = `#${encodeShare(fragment)}`;
  const shareUrl = `${url.origin}/r?s=1${hash}`;
  const courseName = found ? `${found.programme.name}, ${found.institution.shortName}` : verdict.programmeId;
  const actions = verdict.reasons.filter((r) => r.status === "fail" || r.status === "risk" || r.status === "unknown");
  const othersFit = alternatives.some((a) => a.outcome === "FITS" || a.outcome === "AT_RISK");
  const oneSitting = !!found?.programme.requirement?.olevel.sittingOptions.every((o) => o.maxSittings === 1);
  const read = found?.programme.requirement?.utme.source.accessed;
  const ruleStatus = requirementStatus(found?.programme.requirement ?? null);
  // The banner speaks for the whole check: Verified subject rules beside a one-source Post-UTME minimum still rest on one source.
  const status = ruleStatus === "Verified" && verdict.reasons.some((r) => r.code === "VERIFY_SOURCE") ? "One source" : ruleStatus;
  const statusKey = STATUS_TONE[status].key;
  const [disclaimerBefore, disclaimerAfter] = splitTemplate(t.result.disclaimer, {}, "ibass");

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:grid lg:grid-cols-12 lg:gap-10">
      <div className="space-y-6 lg:col-span-8 lg:col-start-5 lg:row-start-1">
        {(shared || fragment.dataVersion !== data.dataVersion || fragment.demoId) && (
          <div className="space-y-3">
            {fragment.demoId && (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Badge variant="risk" className="font-mono">
                  {t.result.demo.badge}
                </Badge>{" "}
                {t.result.demo.note}
              </p>
            )}
            {/* Notes, not alerts: they arrive with the page, and an assertive alert would talk over the polite verdict announcement. */}
            {shared && !fragment.demoId && (
              <Alert role="note">
                <Info aria-hidden />
                <AlertTitle>{t.result.shared.title}</AlertTitle>
                <AlertDescription>
                  {t.result.shared.body}{" "}
                  <Link href="/check" className="font-medium text-primary underline underline-offset-4">
                    {t.result.shared.link}
                  </Link>
                </AlertDescription>
              </Alert>
            )}
            {fragment.dataVersion !== data.dataVersion && (
              <Alert variant="risk" role="note">
                <TriangleAlert aria-hidden />
                <AlertTitle>{t.result.changed.title}</AlertTitle>
                <AlertDescription>{t.result.changed.body}</AlertDescription>
              </Alert>
            )}
          </div>
        )}

        {/* Enters once (rise and fade, 420 ms); the reduced-motion rule in globals.css shows it at once. */}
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
                {/* Keyed by the result, so another verdict types itself in and gets its own bracket; once done, the h1 is exactly the label. */}
                <ScrambleText key={href} parts={[{ text: label, mark: { kind: "bracket", tone: MARK_TONE[OUTCOME_STATUS[verdict.outcome]], delayMs: 240 } }]} />
              </h1>
              {/* mt-4: the bracket's feet reach about 13px below the h1, so the line starts clear of them. */}
              <p className="mt-4 text-muted-foreground">{line}</p>
            </div>
          </div>
          {/* No part breaks inside itself, and the no-break space keeps each "·" at the end of its line. */}
          <p className="mt-6 font-mono text-xs text-muted-foreground">
            {courseName}
            {found?.programme.requirement && (
              <>
                &nbsp;· <span className="whitespace-nowrap">{formatTemplate(t.result.meta.cycle, { cycle: found.programme.requirement.cycle })}</span>
              </>
            )}
            {read && (
              <>
                &nbsp;· <span className="whitespace-nowrap">{formatTemplate(t.result.meta.read, { date: formatDay(read) })}</span>
              </>
            )}
          </p>
          <p className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm text-muted-foreground">
            <StatusBadge status={status} />
            {t.common.statusMeaning[statusKey]}
          </p>
          {verdict.outcome === "FITS" && <p className="mt-2 text-sm font-medium">{fitsNote(verdict.reasons, t)}</p>}
          {/* The host makes a screenshot of this card say where it came from. */}
          <p className="mt-6 border-t pt-4 font-mono text-xs text-muted-foreground">{formatTemplate(t.result.meta.checkedOn, { host: url.host })}</p>
        </section>

        <div>
          <p className="text-sm text-muted-foreground">{reasonCounts(verdict.reasons, t)}</p>
          <details className="mt-1 text-sm">
            <summary className="inline-flex min-h-11 cursor-pointer items-center font-medium text-primary">
              {formatTemplate(t.result.legend, { status: t.common.status[statusKey] })}
            </summary>
            <StatusLegend className="mt-2" />
          </details>
          {/* Said once, before the first card that quotes the engine; only Pidgin has this text. */}
          {t.result.checked.rulesInEnglish && <p className="mt-1 text-sm text-muted-foreground">{t.result.checked.rulesInEnglish}</p>}
        </div>

        {actions.length > 0 && (
          <section aria-labelledby="next-title" className={CARD}>
            <h2 id="next-title" className="text-title">
              <ScrambleText text={t.result.next.title} />
            </h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 marker:text-muted-foreground">
              {actions.map((r, i) => {
                const [before, value, after] = nextStepParts(r, fragment.profile.utme.combination, found?.programme.requirement?.utme, othersFit, t, oneSitting);
                return (
                  <li key={r.code + r.text}>
                    {before}
                    {/* Only the first step circles its value (the score, grade or subject to aim for), in the colour of its status. */}
                    {i === 0 && value ? (
                      <RoughMark kind="circle" tone={MARK_TONE[r.status]} className="mx-1">
                        {value}
                      </RoughMark>
                    ) : (
                      value
                    )}
                    {after}
                  </li>
                );
              })}
            </ul>
            {verdict.outcome === "CANT_TELL" && (
              <a href="https://ibass.jamb.gov.ng" target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-11 items-center font-medium text-primary underline-offset-4 hover:underline">
                {t.result.next.ibass}
                <span className="sr-only"> {t.common.opensInNewTab}</span>
              </a>
            )}
          </section>
        )}

        <section aria-labelledby="checked-title" className={CARD}>
          <h2 id="checked-title" className="text-title">
            <ScrambleText text={t.result.checked.title} />
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t.result.checked.methodBefore}
            <RoughMark kind="underline" tone="primary">
              {t.result.checked.methodMarked}
            </RoughMark>
            {t.result.checked.methodAfter}
          </p>
          {AREA_ORDER.map((area) => {
            const rows = verdict.reasons
              .filter((r) => r.area === area)
              .sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status));
            if (!rows.length) return null;
            return (
              <div key={area} className="mt-5">
                <h3 className="text-subheading">{t.result.area[area]}</h3>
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
              <ScrambleText text={t.result.score.title} />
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
            <ScrambleText text={t.result.alts.title} />
          </h2>
          {groups.length ? (
            // One tab per outcome, best first, so nothing unchecked ever sits beside a fit; the counts show the whole picture at once.
            <Tabs value={tab} onValueChange={(value) => setTabFor({ href, value })} className="mt-4">
              {/* Phones wrap the tabs instead of scrolling them, so every label and count stays in view from 320px. */}
              <TabsList aria-label={t.result.alts.tabs} className="w-full flex-wrap justify-start sm:w-fit">
                {groups.map(({ outcome, items }) => (
                  <TabsTrigger key={outcome} value={outcome} className="flex-auto gap-2 px-3 text-[0.9375rem] sm:flex-none">
                    <span aria-hidden>
                      <VerdictGlyph status={OUTCOME_STATUS[outcome]} label={t.common.verdict[outcome]} className="size-4" />
                    </span>
                    {t.common.verdict[outcome]}
                    <span className="rounded-full border px-1.5 font-mono text-xs tabular-nums">{items.length}</span>
                  </TabsTrigger>
                ))}
              </TabsList>
              {groups.map(({ outcome, items }) => {
                const key = `${href}|${outcome}`;
                const showAll = expandedFor === key;
                return (
                  <TabsContent key={outcome} value={outcome} className="mt-2 text-base">
                    <p className="text-muted-foreground">
                      {outcome === "FITS" && fragment.profile.utme.score === undefined ? t.result.alts.fitsNoScore : t.result.alts[outcome]}
                    </p>
                    <ul id="alt-list" className="mt-4 grid gap-3 sm:grid-cols-2">
                      {(showAll ? items : items.slice(0, 6)).map((a, i) => {
                        const alt = findProgramme(data, a.programmeId);
                        const demand = alt && demandPerPlace(data, alt.programme.fieldId);
                        // The ratio is JAMB's figure for the whole field across the country, so the chip names both.
                        const where = alt?.field?.name ? formatTemplate(t.result.alts.fieldNationwide, { field: alt.field.name }) : t.result.alts.nationwide;
                        const altHash = `#${encodeShare({ ...fragment, profile: { ...fragment.profile, target: { programmeId: a.programmeId } } })}`;
                        const glyph = OUTCOME_STATUS[a.outcome];
                        return (
                          <li key={a.programmeId}>
                            {/* Cards on screen together stagger by 50 ms, top to bottom; later cards enter as they scroll in. */}
                            <Reveal className={CARD_REVEAL} style={{ animationDelay: `${Math.min(i, 5) * 50}ms` }}>
                              {/* A plain link on purpose: the browser's own #-navigation fires hashchange, which this view listens for; next/link's pushState fires nothing. */}
                              <a
                                href={`/r${altHash}`}
                                className="group/alt flex h-full items-start gap-3 rounded-card border bg-card p-4 transition-[background-color,border-color,transform] duration-(--dur-fast) ease-out hover:border-input hover:bg-background active:scale-[0.99]"
                              >
                                <VerdictGlyph status={glyph} className="mt-0.5" label={t.result.glyph[glyph]} />
                                <span className="min-w-0 flex-1">
                                  <span className="block font-medium">{alt?.programme.name ?? a.programmeId}</span>
                                  <span className="block text-sm text-muted-foreground">{alt?.institution.name}</span>
                                  <span className="mt-1 block text-sm">{engineText(a.why, t)}</span>
                                  {/* The engine says this on the course's own result; on a card it would otherwise go unsaid. */}
                                  {alt?.programme.requirement?.postUtme?.firstChoiceOnly && (
                                    <span className="mt-1 block text-sm text-muted-foreground">{formatTemplate(t.result.alts.firstChoice, { school: alt.institution.shortName })}</span>
                                  )}
                                  <Badge variant="muted" className="mt-2 whitespace-normal rounded-inset text-left">
                                    {demand
                                      ? formatTemplate(t.result.alts.demand, { ratio: demand.ratio.toFixed(1), where, cycle: demand.cycle })
                                      : t.result.alts.demandUnknown}
                                  </Badge>
                                </span>
                                <ArrowRight
                                  aria-hidden
                                  className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform duration-(--dur-fast) ease-out group-hover/alt:translate-x-0.5 group-hover/alt:text-primary"
                                />
                              </a>
                            </Reveal>
                          </li>
                        );
                      })}
                    </ul>
                    {items.length > 6 && (
                      <Button variant="secondary" size="touch" className="mt-4" aria-controls="alt-list" aria-expanded={showAll} onClick={() => setExpandedFor(showAll ? null : key)}>
                        {showAll ? t.result.alts.showFewer : formatTemplate(t.result.alts.showAll, { n: items.length })}
                      </Button>
                    )}
                  </TabsContent>
                );
              })}
            </Tabs>
          ) : (
            <p className="mt-3 text-muted-foreground">
              {t.result.alts.none}{" "}
              <Link href="/sources" className="font-medium text-primary underline-offset-4 hover:underline">
                {t.result.alts.noneLink}
              </Link>
            </p>
          )}
        </section>

        <Alert role="note">
          <Info aria-hidden />
          <AlertDescription>
            {disclaimerBefore}
            <a href="https://ibass.jamb.gov.ng" target="_blank" rel="noreferrer" className="font-medium text-primary underline underline-offset-4">
              JAMB IBASS<span className="sr-only"> {t.common.opensInNewTab}</span>
            </a>
            {disclaimerAfter}
          </AlertDescription>
        </Alert>

        <div className="flex flex-wrap items-center gap-3">
          <ShareActions url={shareUrl} message={formatTemplate(t.result.share.message, { course: courseName, label })} />
          <Link href={`/check?step=1${hash}`} className="inline-flex min-h-11 items-center px-2 font-medium text-primary underline-offset-4 hover:underline">
            {t.result.another}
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
  const { t } = useApp();
  // Same frame as the result, so the page doesn't jump when the verdict replaces it.
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:grid lg:grid-cols-12 lg:gap-10" aria-busy="true" aria-label={t.result.loading}>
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
  const { t } = useApp();
  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <div className="rounded-card border bg-card p-8 text-center">
        <h1 className="text-title">
          <ScrambleText text={t.result.broken.title} />
        </h1>
        <p className="mt-2 text-muted-foreground">{t.result.broken.body}</p>
        <Button asChild size="touch" className="mt-6 px-5">
          <Link href="/check">{t.result.broken.cta}</Link>
        </Button>
      </div>
    </div>
  );
}
