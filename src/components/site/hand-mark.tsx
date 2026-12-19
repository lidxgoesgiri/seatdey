import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type Kind = "underline" | "circle" | "bracket";
type Stroke = { box: string; viewBox: string; d: string; reveal: number };

// Each stroke stretches with its word (preserveAspectRatio="none"), so nothing is measured; boxes are in em and %.
const MARKS: Record<Kind, Stroke[]> = {
  underline: [
    { box: "bottom-[-0.07em] left-0 h-[0.3em] w-full", viewBox: "0 0 100 12", d: "M2 7 C18 4.6 34 8.6 52 6.4 S84 4.4 98 6.2", reveal: 10 },
  ],
  circle: [
    {
      box: "top-[-0.12em] left-[-12%] h-[calc(100%_+_0.24em)] w-[124%]",
      viewBox: "0 0 100 50",
      d: "M62 5 C36 1.5 6 7 3.5 24 C1.5 39 27 48.5 53 47 C80 45.5 98.5 37 97 22.5 C95.5 10 75 4 40 9.5",
      reveal: 8,
    },
  ],
  bracket: [
    { box: "top-[0.06em] left-0 h-[calc(100%_-_0.08em)] w-[0.26em]", viewBox: "0 0 10 100", d: "M9 3 C4 3.2 2.2 4.5 2.4 10 L2.8 90 C2.9 95.5 4.5 96.8 9.5 96.6", reveal: 16 },
    { box: "top-[0.06em] right-0 h-[calc(100%_-_0.08em)] w-[0.26em]", viewBox: "0 0 10 100", d: "M1 3.4 C6 3.2 7.8 4.6 7.6 10 L7.2 90 C7.1 95.5 5.5 96.8 0.5 96.6", reveal: 16 },
  ],
};

/** Pure SVG, no script: drawn once by CSS (fully drawn under reduced motion) and adds no text to its heading. */
export function HandMark({ kind, markClassName, delayMs = 0, children }: { kind: Kind; markClassName?: string; delayMs?: number; children: ReactNode }) {
  const id = useId();
  return (
    // Brackets sit beside the word, so they get room; the underline and circle draw over the word's own box.
    <span className={cn("relative inline-block", kind === "bracket" && "px-[0.4em]")}>
      {children}
      {MARKS[kind].map((stroke, i) => (
        <svg
          key={stroke.d}
          aria-hidden="true"
          viewBox={stroke.viewBox}
          preserveAspectRatio="none"
          fill="none"
          className={cn("pointer-events-none absolute overflow-visible", stroke.box, markClassName)}
        >
          {/* The draw runs on a mask: Chromium mis-scales pathLength dashes on a non-scaling stroke, leaving gaps. */}
          <mask id={`${id}${i}`} maskUnits="userSpaceOnUse" x="-50%" y="-50%" width="200%" height="200%">
            <path
              d={stroke.d}
              pathLength={1}
              // A gap of 2, not 1: with dashoffset 1 the next dash would start exactly at the end and paint a dot there.
              strokeDasharray="1 2"
              stroke="#fff"
              strokeWidth={stroke.reveal}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="animate-hand-draw"
              style={{ animationDelay: `${delayMs}ms` }}
            />
          </mask>
          <path
            d={stroke.d}
            mask={`url(#${id}${i})`}
            stroke="currentColor"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      ))}
    </span>
  );
}
