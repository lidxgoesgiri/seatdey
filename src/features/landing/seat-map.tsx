import { SeatGlyph } from "@/components/site/seat-glyph";

// 52 of 100 seats empty ≈ 701,805 of 1,352,297 places unfilled (52%), Edugist, Nov 2026 (PRD §2).
const SEATS = Array.from({ length: 100 }, (_, i) => ((i * 37) % 100 < 48 ? "filled" : "empty"));
const YOURS = SEATS.indexOf("empty", 57);

export function SeatMap({ caption }: { caption: string }) {
  return (
    <div role="img" aria-label={caption} className="grid w-full max-w-[360px] grid-cols-10 gap-1.5">
      {SEATS.map((variant, i) => (
        <SeatGlyph key={i} variant={i === YOURS ? "yours" : (variant as "filled" | "empty")} className="aspect-square h-auto w-full" />
      ))}
    </div>
  );
}
