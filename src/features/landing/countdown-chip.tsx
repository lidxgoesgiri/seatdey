"use client";

import { useSyncExternalStore } from "react";

// UTME 2027 registration window: 7 Dec 2026 – 17 Jan 2027 (Vanguard, PRD §2). End of the last day in Lagos (UTC+1).
const CLOSES = Date.parse("2027-01-17T23:59:59+01:00");
const noop = () => () => {};

export function CountdownChip() {
  const now = useSyncExternalStore(noop, () => Math.floor(Date.now() / 3_600_000) * 3_600_000, () => null);
  if (now !== null && now > CLOSES) return null;
  // The static HTML carries the date, so the deadline shows before (or without) JavaScript; the browser adds the day count.
  const days = now === null ? null : Math.ceil((CLOSES - now) / 86_400_000);
  return (
    <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-sm font-semibold">
      <span className="size-2 rounded-full bg-risk-glyph" aria-hidden />
      UTME 2027 registration closes 17 Jan 2027{days !== null && ` · ${days === 1 ? "last day" : `${days} days left`}`}
    </p>
  );
}
