"use client";

import { useApp } from "@/components/providers";
import type { RequirementStatus } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { StatusBadge } from "./status-badge";
import { STATUS_TONE } from "./status-tone";
import { VerdictGlyph } from "./verdict-glyph";

/** What each requirement status means, in plain words with what to do. Shared by the result page and /sources. */
export function StatusLegend({ className }: { className?: string }) {
  const { t } = useApp();
  return (
    <dl className={cn("grid max-w-[65ch] gap-x-4 gap-y-2 sm:grid-cols-[auto_1fr]", className)}>
      {(Object.entries(STATUS_TONE) as [RequirementStatus, (typeof STATUS_TONE)[RequirementStatus]][]).map(([status, tone]) => (
        <div key={status} className="contents">
          <dt className="flex items-center gap-2">
            <span aria-hidden>
              <VerdictGlyph status={tone.glyph} label={t.common.status[tone.key]} className="size-4" />
            </span>
            <StatusBadge status={status} />
          </dt>
          <dd className="text-muted-foreground">{t.common.statusMeaning[tone.key]}</dd>
        </div>
      ))}
    </dl>
  );
}
