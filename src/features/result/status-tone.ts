import type { Dictionary } from "@/i18n";
// Types only: the /sources course finder renders this in the browser, and the catalog's values would bring Zod with them.
import type { RequirementStatus } from "@/lib/catalog";
import type { GlyphStatus } from "./verdict-glyph";

// A plain module, not the "use client" badge: a server component that reads this gets the object, not a client reference.
// Glyphs follow the engine: a one-source rule adds a risk line, conflicts and missing data add unknown ones.
// `key` picks the label in `t.common.status` and the meaning in `t.common.statusMeaning`; the order is the legend's.
export const STATUS_TONE: Record<RequirementStatus, { badge: "default" | "risk" | "unknown"; glyph: GlyphStatus; key: keyof Dictionary["common"]["status"] }> = {
  Verified: { badge: "default", glyph: "pass", key: "verified" },
  "One source": { badge: "risk", glyph: "risk", key: "oneSource" },
  "Sources disagree": { badge: "unknown", glyph: "unknown", key: "sourcesDisagree" },
  "Can't tell": { badge: "unknown", glyph: "unknown", key: "cantTell" },
};
