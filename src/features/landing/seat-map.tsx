import { Reveal } from "@/components/site/reveal";
import { SeatGlyph } from "@/components/site/seat-glyph";

// 52 of 100 seats empty ≈ 701,805 of 1,352,297 places unfilled (52%), Edugist, Nov 2026 (PRD §2).
const SEATS = Array.from({ length: 100 }, (_, i) => ((i * 37) % 100 < 48 ? "filled" : "empty"));
const YOURS = SEATS.indexOf("empty", 57);

/** Seats appear row by row when the map scrolls into view, then the green one pulses once (PRD §6.6 #12, globals.css). */
export function SeatMap({ caption }: { caption: string }) {
  return (
    <div className="rounded-card border bg-card p-5 sm:p-6">
      {/* The map is already named by the caption, so screen readers hear it once. */}
      <p aria-hidden className="border-b pb-3 text-sm text-muted-foreground">
        {caption}
      </p>
      <Reveal role="img" aria-label={caption} className="seat-map mt-5 grid w-full max-w-[360px] grid-cols-10 gap-1.5">
        {SEATS.map((variant, i) => (
          <SeatGlyph
            key={i}
            variant={i === YOURS ? "yours" : (variant as "filled" | "empty")}
            className={i === YOURS ? "seat seat-yours aspect-square h-auto w-full" : "seat aspect-square h-auto w-full"}
            style={{ "--i": i } as React.CSSProperties}
          />
        ))}
      </Reveal>
    </div>
  );
}
