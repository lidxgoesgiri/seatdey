import { Badge } from "@/components/ui/badge";
// Types only: the /sources course finder renders this in the browser, and the catalog's values would bring Zod with them.
import type { RequirementStatus } from "@/lib/catalog";
import type { GlyphStatus } from "./verdict-glyph";

// Glyphs follow the engine: a one-source rule adds a risk line, conflicts and missing data add unknown ones.
export const STATUS_TONE: Record<RequirementStatus, { badge: "default" | "risk" | "unknown"; glyph: GlyphStatus }> = {
  Verified: { badge: "default", glyph: "pass" },
  "One source": { badge: "risk", glyph: "risk" },
  "Sources disagree": { badge: "unknown", glyph: "unknown" },
  "Can't tell": { badge: "unknown", glyph: "unknown" },
};

/** A requirement status as a toned tag; the result page and /sources use the same mapping. */
export function StatusBadge({ status }: { status: RequirementStatus }) {
  return <Badge variant={STATUS_TONE[status].badge}>{status}</Badge>;
}
