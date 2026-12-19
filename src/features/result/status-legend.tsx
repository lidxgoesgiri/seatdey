import { STATUS_MEANING, type RequirementStatus } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { STATUS_TONE, StatusBadge } from "./status-badge";
import { VerdictGlyph } from "./verdict-glyph";

/** What each requirement status means, in plain words with what to do. Shared by the result page and /sources. */
export function StatusLegend({ className }: { className?: string }) {
  return (
    <dl className={cn("grid max-w-[65ch] gap-x-4 gap-y-2 sm:grid-cols-[auto_1fr]", className)}>
      {(Object.entries(STATUS_MEANING) as [RequirementStatus, string][]).map(([label, meaning]) => (
        <div key={label} className="contents">
          <dt className="flex items-center gap-2">
            <span aria-hidden>
              <VerdictGlyph status={STATUS_TONE[label].glyph} className="size-4" />
            </span>
            <StatusBadge status={label} />
          </dt>
          <dd className="text-muted-foreground">{meaning}</dd>
        </div>
      ))}
    </dl>
  );
}
