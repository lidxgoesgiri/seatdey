"use client";

import { ChevronDown, ExternalLink } from "lucide-react";
import type { Reason } from "@/contracts";
import { useApp } from "@/components/providers";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { formatTemplate } from "@/i18n";
import { verifiedSource } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { formatDay } from "./copy";
import { StatusBadge } from "./status-badge";
import { VerdictGlyph } from "./verdict-glyph";

export function ReasonRow({ reason, index = 0 }: { reason: Reason; index?: number }) {
  const { t } = useApp();
  const { source } = reason;
  // Stagger the first 8 rows by 40 ms so they read top to bottom; later rows appear at once (PRD §6.6 #7).
  const reveal = index < 8 ? { className: "animate-in fade-in slide-in-from-bottom-1 fill-mode-both duration-(--dur-base) ease-out", style: { animationDelay: `${index * 40}ms` } } : undefined;
  return (
    <li className={cn("py-3", reveal?.className)} style={reveal?.style}>
      <Collapsible>
        <div className="flex items-start gap-3">
          <VerdictGlyph status={reason.status} className="mt-0.5" label={t.result.glyph[reason.status]} />
          <div className="min-w-0 flex-1">
            <p>{reason.text}</p>
            {source && (
              <>
                {/* Provenance stays in view on every sourced line, so nobody has to open the quote to see where a rule comes from. */}
                <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                  <StatusBadge status={verifiedSource(source) ? "Verified" : "One source"} />
                  <span>{formatTemplate(source.kind === "official" ? t.result.reason.official : t.result.reason.secondary, { date: formatDay(source.accessed) })}</span>
                </p>
                <CollapsibleTrigger className="group mt-1 inline-flex min-h-11 items-center gap-1 rounded-control text-sm font-medium text-primary">
                  {t.result.reason.source}
                  <ChevronDown aria-hidden className="size-4 transition-transform duration-(--dur-fast) ease-out group-data-[state=open]:rotate-180" />
                </CollapsibleTrigger>
              </>
            )}
          </div>
        </div>
        {source && (
          <CollapsibleContent className="ml-8 mt-1 rounded-inset border bg-background p-3 text-sm duration-(--dur-fast) ease-out data-[state=open]:animate-in data-[state=open]:fade-in">
            <blockquote className="border-l-2 border-input pl-3 italic text-foreground">“{source.quote}”</blockquote>
            <p className="mt-2 text-muted-foreground">{source.edition}</p>
            <a href={source.url} target="_blank" rel="noreferrer" className="mt-1 inline-flex min-h-11 items-center gap-1 font-medium text-primary underline-offset-4 hover:underline">
              {t.result.reason.open} <ExternalLink aria-hidden className="size-3.5" />
              <span className="sr-only">{t.common.opensInNewTab}</span>
            </a>
          </CollapsibleContent>
        )}
      </Collapsible>
    </li>
  );
}
