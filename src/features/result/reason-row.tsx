"use client";

import { ChevronDown, ExternalLink } from "lucide-react";
import type { Reason } from "@/contracts";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import { VerdictGlyph } from "./verdict-glyph";

const READ = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function ReasonRow({ reason, index = 0 }: { reason: Reason; index?: number }) {
  const { source } = reason;
  // Stagger the first 8 rows by 40 ms so they read top to bottom; later rows appear at once (PRD §6.6 #7).
  const reveal = index < 8 ? { className: "animate-in fade-in slide-in-from-bottom-1", style: { animationDelay: `${index * 40}ms`, animationDuration: "var(--dur-base)" } } : undefined;
  return (
    <li className={cn("py-3", reveal?.className)} style={reveal?.style}>
      <Collapsible>
        <div className="flex items-start gap-3">
          <VerdictGlyph status={reason.status} className="mt-0.5" />
          <div className="min-w-0 flex-1">
            <p>{reason.text}</p>
            {source && (
              <CollapsibleTrigger className="group mt-1 inline-flex min-h-11 items-center gap-1 rounded-md text-sm font-semibold text-primary">
                Source
                <ChevronDown aria-hidden className="size-4 transition-transform duration-(--dur-base) ease-move group-data-[state=open]:rotate-180" />
              </CollapsibleTrigger>
            )}
          </div>
        </div>
        {source && (
          <CollapsibleContent className="ml-8 mt-1 rounded-lg border border-border bg-card p-3 text-sm data-[state=open]:animate-in data-[state=open]:fade-in">
            <blockquote className="border-l-2 border-input pl-3 italic text-foreground">“{source.quote}”</blockquote>
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
              <span
                className={
                  source.kind === "official" && source.secondCheck?.agrees
                    ? "rounded-full border border-input px-2 py-0.5 text-xs font-semibold text-foreground"
                    : "rounded-full bg-risk-bg px-2 py-0.5 text-xs font-semibold text-risk"
                }
              >
                {source.kind === "official" && source.secondCheck?.agrees ? "Official" : "Verify"}
              </span>
              <span>{source.edition}</span>
              <span>Read on {READ.format(new Date(source.accessed))}</span>
            </p>
            <a href={source.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-11 items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline">
              Open source <ExternalLink aria-hidden className="size-3.5" />
              <span className="sr-only">(opens in new tab)</span>
            </a>
          </CollapsibleContent>
        )}
      </Collapsible>
    </li>
  );
}
