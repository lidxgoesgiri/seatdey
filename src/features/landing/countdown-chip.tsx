"use client";

import { useSyncExternalStore } from "react";
import { useApp } from "@/components/providers";
import { withSlot } from "@/features/landing/section";

// UTME 2027 registration window: 7 Dec 2026 – 17 Jan 2027 (Vanguard, PRD §2). End of the last day in Lagos (UTC+1).
const CLOSES = Date.parse("2027-01-17T23:59:59+01:00");
const noop = () => () => {};

export function CountdownChip() {
  const { t } = useApp();
  const c = t.landing.countdown;
  const now = useSyncExternalStore(noop, () => Math.floor(Date.now() / 3_600_000) * 3_600_000, () => null);
  if (now !== null && now > CLOSES) return null;
  // The static HTML carries the date, so the deadline shows before (or without) JavaScript; the browser adds the day count.
  const days = now === null ? null : Math.ceil((CLOSES - now) / 86_400_000);
  return (
    // Phones keep room for two lines: the static HTML is English, and a longer language can wrap once it hydrates.
    <div className="max-sm:min-h-10.5">
      <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium">
        <span className="size-2 shrink-0 rounded-full bg-risk-glyph" aria-hidden />
        <span>
          {c.closes}
          {/* Until the browser knows the date, an invisible "00 days left" holds the count's room, so the chip can't re-wrap and push the heading down. */}
          <span className={days === null ? "invisible noscript:hidden" : undefined}>
            {" · "}
            {days === 1 ? (
              c.lastDay
            ) : (
              <span className="whitespace-nowrap">{withSlot(c.daysLeft, "days", <span className="font-mono tabular-nums">{days ?? "00"}</span>)}</span>
            )}
          </span>
        </span>
      </p>
    </div>
  );
}
