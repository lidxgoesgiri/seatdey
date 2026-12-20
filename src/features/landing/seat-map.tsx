"use client";

import { useRef } from "react";
import { useApp } from "@/components/providers";
import { RoughMark } from "@/components/site/rough-mark";
import { SeatGlyph } from "@/components/site/seat-glyph";
import { BODY, markedParts, NewTabLink, SECTION, SectionHead } from "@/features/landing/section";
import { useMediaQuery } from "@/hooks/use-media-query";
import { easeOutCubic, lerp, PINNABLE, rangeProgress, useScrollProgress } from "@/lib/scroll-scrub";
import { cn } from "@/lib/utils";

// 52 of 100 seats empty ≈ 701,805 of 1,352,297 places unfilled (52%), Edugist, Nov 2026 (PRD §2).
const SEATS = Array.from({ length: 100 }, (_, i) => ((i * 37) % 100 < 48 ? "filled" : "empty"));
const YOURS = SEATS.indexOf("empty", 57);
const SEAT = "block aspect-square h-auto w-full";
// Rows fill one after another over the first two thirds of the pin; then "your" seat appears and gets its circle.
const ROW_STEP = 0.06;
const ROW_SPAN = 0.12;
const YOURS_FROM = 0.72;
const YOURS_TO = 0.86;
const MARK_AT = 0.9;

/** Section 01. On desktop it pins while the taken seats fill row by row; phones, reduced motion and no-JS see the full map. */
export function SeatsSection() {
  const { t } = useApp();
  const s = t.landing.seats;
  const ref = useRef<HTMLElement>(null);
  const pinned = useScrollProgress(ref, { pin: true, pinLength: "110%" });
  const p = useMediaQuery(PINNABLE) ? pinned : 1;
  return (
    <section ref={ref} aria-labelledby="seats-title" className={cn(SECTION, "lg:items-center lg:py-16")}>
      <SectionHead id="seats-title" kicker="01" parts={markedParts(s.title, { kind: "circle", tone: "risk" })} className="lg:col-span-5">
        <p className={cn(BODY, "mt-4")}>
          {s.body}{" "}
          <NewTabLink href="https://edugist.org/jamb-nigerian-universities-leave-over-700000-admission-slots-unfilled-in-2026/">{s.source}</NewTabLink>
        </p>
      </SectionHead>
      <div className="lg:col-span-7">
        <SeatMap caption={s.caption} progress={p} />
      </div>
    </section>
  );
}

function SeatMap({ caption, progress: p }: { caption: string; progress: number }) {
  const yours = easeOutCubic(rangeProgress(p, YOURS_FROM, YOURS_TO));
  return (
    <div className="rounded-card border bg-card p-5 sm:p-6">
      {/* The map is already named by the caption, so screen readers hear it once. */}
      <p aria-hidden className="border-b pb-3 text-sm text-muted-foreground">
        {caption}
      </p>
      <div role="img" aria-label={caption} className="mx-auto mt-5 grid w-full max-w-[360px] grid-cols-10 gap-1.5 lg:max-w-[400px]">
        {SEATS.map((variant, i) => {
          if (i === YOURS) {
            return (
              // Until it turns green, "your" seat is an empty one like its neighbours.
              <span key={i} className="relative grid">
                {p < 1 && <SeatGlyph variant="empty" className={cn(SEAT, "absolute inset-0")} style={{ opacity: 1 - yours }} />}
                {/* -mx cancels the room RoughMark keeps beside a circle, so this seat stays the size of the others. */}
                <RoughMark kind="circle" tone="fits" padding={3} strokeWidth={2.5} show={p >= MARK_AT} className="-mx-[3px] grid">
                  <SeatGlyph
                    variant="yours"
                    className={SEAT}
                    style={p < 1 ? { opacity: yours, transform: `scale(${lerp(0.4, 1, yours).toFixed(3)})` } : undefined}
                  />
                </RoughMark>
              </span>
            );
          }
          if (variant === "empty" || p >= 1) return <SeatGlyph key={i} variant={variant as "filled" | "empty"} className={SEAT} />;
          // A taken seat fills in over its empty outline as its row's turn comes.
          const row = Math.floor(i / 10);
          const fill = rangeProgress(p, row * ROW_STEP, row * ROW_STEP + ROW_SPAN);
          return (
            <span key={i} className="relative">
              <SeatGlyph variant="empty" className={SEAT} />
              <SeatGlyph variant="filled" className={cn(SEAT, "absolute inset-0")} style={{ opacity: fill }} />
            </span>
          );
        })}
      </div>
    </div>
  );
}
