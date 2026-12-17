import { Badge } from "@/components/ui/badge";
import { STATUS_MEANING } from "@/lib/catalog";
import { cn } from "@/lib/utils";

/** What each requirement status means, in plain words with what to do. Shared by the result page and /sources. */
export function StatusLegend({ className }: { className?: string }) {
  return (
    <dl className={cn("grid max-w-[65ch] gap-x-4 gap-y-2 sm:grid-cols-[auto_1fr]", className)}>
      {Object.entries(STATUS_MEANING).map(([label, meaning]) => (
        <div key={label} className="contents">
          <dt>
            <Badge variant={label === "Verified" ? "outline" : "secondary"}>{label}</Badge>
          </dt>
          <dd className="text-muted-foreground">{meaning}</dd>
        </div>
      ))}
    </dl>
  );
}
