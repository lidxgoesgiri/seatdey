"use client";

// The language-dependent parts of /sources. The page stays a server component that counts the data and renders the
// requirements, quotes and names; these small pieces only turn its numbers and labels into the reader's language.
import { useRef, type ReactNode } from "react";
import { useApp } from "@/components/providers";
import { RoughMark } from "@/components/site/rough-mark";
import { ScrambleText } from "@/components/site/scramble-text";
import { ScrubHeading } from "@/components/site/scrub-heading";
import { formatTemplate, type Dictionary } from "@/i18n";
import { useScrollProgress } from "@/lib/scroll-scrub";
import { fillTemplate } from "./template";

type SourcesText = Dictionary["sources"];
/** Entries of the sources dictionary that are a plain string or template. */
export type TextKey = { [K in keyof SourcesText]: SourcesText[K] extends string ? K : never }[keyof SourcesText];

/** One translated label inside server-rendered markup; `vars` may hold elements (a score in mono) as well as text. */
export function Say({ k, vars = {} }: { k: TextKey; vars?: Record<string, ReactNode> }) {
  const { t } = useApp();
  return fillTemplate(t.sources[k], vars);
}

export function NewTabNote() {
  const { t } = useApp();
  return <span className="sr-only"> {t.common.opensInNewTab}</span>;
}

/** "Official · read 16 Dec 2026 · second check: … (agrees)". Dates and editions stay as written. */
export function SourceMeta({ official, read, check }: { official: boolean; read: string; check?: { edition: string; agrees: boolean } }) {
  const { t } = useApp();
  const s = t.sources;
  return (
    <p className="mt-1 text-sm text-muted-foreground">
      {official ? s.official : s.secondary} · {formatTemplate(s.read, { date: read })}
      {check && ` · ${formatTemplate(check.agrees ? s.secondAgrees : s.secondDisagrees, { edition: check.edition })}`}
    </p>
  );
}

/** Title and intro across the full width: the title on the left, the intro beside it from `lg`. */
export function SourcesHeader({ courses, institutions }: { courses: number; institutions: number }) {
  const { t } = useApp();
  return (
    <div className="lg:grid lg:grid-cols-12 lg:items-end lg:gap-x-10">
      <h1 className="text-display lg:col-span-7">
        <ScrambleText text={t.sources.title} />
      </h1>
      <p className="mt-4 max-w-[60ch] text-lead text-muted-foreground lg:col-span-5 lg:mt-0">
        {formatTemplate(t.sources.intro, { courses, institutions })}
      </p>
    </div>
  );
}

/** The sticky section list beside the content, from `lg`. */
export function OnThisPage({ institutions }: { institutions: { id: string; shortName: string }[] }) {
  const { t } = useApp();
  const links = [
    { href: "#method", label: t.sources.methodTitle },
    { href: "#national", label: t.sources.nationalNav },
    ...institutions.map((i) => ({ href: `#${i.id}`, label: i.shortName })),
  ];
  return (
    <nav aria-labelledby="on-this-page" className="hidden lg:col-span-3 lg:block">
      <div className="sticky top-20">
        <p id="on-this-page" className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
          {t.sources.onThisPage}
        </p>
        <ul className="mt-2 space-y-1 text-sm">
          {links.map((link) => (
            <li key={link.href}>
              <a href={link.href} className="flex min-h-11 items-center font-semibold text-muted-foreground hover:text-foreground">
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}

type HeadingProps = { id: string; className?: string } & ({ text: string } | { k: TextKey; vars?: Record<string, string | number> });

/** A section heading whose words rise in as it scrolls up the page; `k` names translated text, `text` is a name kept as written. */
export function SectionHeading(props: HeadingProps) {
  const { t } = useApp();
  const ref = useRef<HTMLDivElement>(null);
  const progress = useScrollProgress(ref);
  const text = "text" in props ? props.text : formatTemplate(t.sources[props.k], props.vars ?? {});
  return (
    <div ref={ref}>
      <ScrubHeading id={props.id} progress={progress} parts={[{ text }]} className={props.className} />
    </div>
  );
}

/** The "How we check" list; the number of verified courses and the "One source" label carry marks. */
export function MethodList({
  verified,
  total,
  oneSource,
  disagree,
  dataVersion,
}: {
  verified: number;
  total: number;
  oneSource: number;
  disagree: number;
  dataVersion: string;
}) {
  const { t } = useApp();
  const s = t.sources;
  return (
    <ul className="list-disc space-y-2 pl-5">
      <li>
        {fillTemplate(s.method(disagree), {
          // mx-1: air between the box's strokes and the words beside it.
          verified: (
            <RoughMark kind="box" tone="primary" className="mx-1">
              {verified}
            </RoughMark>
          ),
          total,
          oneSource,
          // multiline keeps the mark inline, so a line never breaks between the label and its quotation marks.
          oneSourceLabel: (
            <RoughMark kind="underline" tone="risk" multiline>
              {t.common.status.oneSource}
            </RoughMark>
          ),
          disagree,
        })}
      </li>
      <li>{s.methodLatest}</li>
      <li>{s.methodNoGuess}</li>
      <li>{fillTemplate(s.methodDates, { version: <span className="font-mono">{dataVersion}</span> })}</li>
    </ul>
  );
}
