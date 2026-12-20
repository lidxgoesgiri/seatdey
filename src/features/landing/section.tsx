"use client";

import { useRef, type ReactNode } from "react";
import { useApp } from "@/components/providers";
import { RoughMark, type MarkKind, type MarkTone } from "@/components/site/rough-mark";
import { ScrubHeading, type ScrubPart } from "@/components/site/scrub-heading";
import { Badge } from "@/components/ui/badge";
import { formatTemplate } from "@/i18n";
import { useScrollProgress } from "@/lib/scroll-scrub";

/** One sentence with its rough-marked words; each locale owns the whole split. */
export type Split = { before: string; marked: string; after?: string };
type Vars = Record<string, string | number>;

// HeardRight's 12-column rhythm on desktop: kicker and heading in 5 columns, content in 7.
export const SECTION = "grid gap-6 py-12 sm:gap-8 sm:py-24 lg:grid-cols-12 lg:gap-x-10";
export const BODY = "text-base leading-relaxed text-muted-foreground";
export const LINK = "font-medium text-primary underline underline-offset-4 hover:decoration-2";

export const markedParts = (text: Split, mark: { kind: MarkKind; tone: MarkTone }): ScrubPart[] =>
  [{ text: text.before }, { text: text.marked, mark }, { text: text.after ?? "" }].filter((part) => part.text);

/** A section's kicker and heading; the words scrub in as it scrolls into view. Its own component, so scrubbing re-renders only this. */
export function SectionHead({ id, kicker, parts, className, children }: { id: string; kicker: string; parts: readonly ScrubPart[]; className?: string; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const progress = useScrollProgress(ref);
  return (
    <div ref={ref} className={className}>
      <Badge aria-hidden variant="muted" className="font-mono">
        {kicker}
      </Badge>
      <ScrubHeading id={id} progress={progress} className="mt-3 text-display" parts={parts} />
      {children}
    </div>
  );
}

export function Marked({ text, kind, tone, vars, className }: { text: Split; kind: MarkKind; tone: MarkTone; vars?: Vars; className?: string }) {
  const fill = (template: string) => (vars ? formatTemplate(template, vars) : template);
  return (
    <>
      {fill(text.before)}
      <RoughMark kind={kind} tone={tone} className={className}>
        {fill(text.marked)}
      </RoughMark>
      {fill(text.after ?? "")}
    </>
  );
}

/** Fills a template and puts `node` where `{slot}` sits, so a number can carry its own styling inside any locale's sentence. */
export function withSlot(template: string, slot: string, node: ReactNode, vars: Vars = {}) {
  const [before, after = ""] = template.split(`{${slot}}`);
  return (
    <>
      {formatTemplate(before, vars)}
      {node}
      {formatTemplate(after, vars)}
    </>
  );
}

export function NewTabLink({ href, children }: { href: string; children: ReactNode }) {
  const { t } = useApp();
  return (
    <a href={href} target="_blank" rel="noreferrer" className={LINK}>
      {children}
      <span className="sr-only"> {t.common.opensInNewTab}</span>
    </a>
  );
}
