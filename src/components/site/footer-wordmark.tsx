"use client";

import { useRef } from "react";

// User units: "SeatDey" in Atkinson Next 800 at font-size 100 and 0.02em tracking is 409.7 wide (ink 85 tall).
const WIDTH = 416;
const HEIGHT = 94;
const REST = "translate(237px, 24px)";
// textLength holds the word to the measured width, so a fallback font can't spill out of the box before the webfont loads.
const WORD = { x: 4, y: 72, fontSize: 100, textLength: 409.7, lengthAdjust: "spacingAndGlyphs" };

/** The footer's big outlined wordmark, as wide as the page column. A blue glow follows a mouse or pen; on touch and under reduced motion it stays put. */
export function FooterWordmark() {
  const glow = useRef<SVGCircleElement>(null);
  const follows = useRef(false);

  const follow = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!follows.current || !glow.current) return;
    const box = e.currentTarget.getBoundingClientRect();
    glow.current.style.transform = `translate(${((e.clientX - box.left) / box.width) * WIDTH}px, ${((e.clientY - box.top) / box.height) * HEIGHT}px)`;
  };

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="mt-10 block h-auto w-full text-foreground"
      onPointerEnter={(e) => {
        follows.current = e.pointerType !== "touch" && !matchMedia("(prefers-reduced-motion: reduce)").matches;
        follow(e);
      }}
      onPointerMove={follow}
      onPointerLeave={() => {
        follows.current = false;
        if (glow.current) glow.current.style.transform = REST;
      }}
    >
      <defs>
        <linearGradient id="footer-wordmark-ink" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.34" />
          <stop offset="0.55" stopColor="currentColor" stopOpacity="0.2" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0.07" />
        </linearGradient>
        <radialGradient id="footer-wordmark-glow" className="text-primary">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.75" />
          <stop offset="0.5" stopColor="currentColor" stopOpacity="0.28" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
        {/* Only the outer half of the stroke shows: the glyph fill knocks out the inner half and any overlapping contours. */}
        <mask id="footer-wordmark-outline" className="font-extrabold tracking-[0.02em]">
          {/* At full column width one user unit is up to 2.7px, so wide screens take a thinner stroke for the same hairline. */}
          <text {...WORD} fill="none" stroke="white" strokeLinejoin="round" className="stroke-[3] md:stroke-[1.5]">
            SeatDey
          </text>
          <text {...WORD} fill="black">
            SeatDey
          </text>
        </mask>
      </defs>
      <g mask="url(#footer-wordmark-outline)">
        <rect width={WIDTH} height={HEIGHT} fill="url(#footer-wordmark-ink)" />
        <circle ref={glow} r="100" fill="url(#footer-wordmark-glow)" style={{ transform: REST }} className="transition-transform duration-(--dur-base) ease-out" />
      </g>
    </svg>
  );
}
