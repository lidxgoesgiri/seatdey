"use client";

import { Pen } from "lucide-react";
import { LazyMotion, useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const loadFeatures = () => import("@/lib/motion-features").then((mod) => mod.default);

const PAD_X = 6;
const PAD_Y = 4;
// Where the nib sits inside the 20 px lucide Pen, so the nib, not the icon's corner, traces the line.
const NIB = { x: 2, y: 18 };
const DRAW = { duration: 0.6, ease: "linear" } as const;

/** The animated part of PointerHighlight, loaded on its own so the headline ships no Motion code up front. */
export function PenMark({
  target,
  rectangleClassName,
  pointerClassName,
}: {
  target: React.RefObject<HTMLSpanElement | null>;
  rectangleClassName?: string;
  pointerClassName?: string;
}) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [penDone, setPenDone] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    const node = target.current;
    if (!node) return;
    let observer: ResizeObserver | undefined;
    let cancelled = false;
    // A swap from the fallback font changes the word's width, so measure once the real font is in.
    void document.fonts.ready.then(() => {
      if (cancelled) return;
      observer = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }));
      observer.observe(node);
    });
    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, [target]);

  if (!size || size.w <= 0) return null;
  const box = { w: size.w + PAD_X * 2, h: size.h + PAD_Y * 2 };
  // The rect's stroke runs clockwise from the top-left corner; the nib visits the same corners at matching times.
  const x0 = 1 - PAD_X;
  const y0 = 1 - PAD_Y;
  const x1 = x0 + box.w - 2;
  const y1 = y0 + box.h - 2;
  const perimeter = 2 * (x1 - x0 + (y1 - y0));
  const times = [0, (x1 - x0) / perimeter, (x1 - x0 + (y1 - y0)) / perimeter, (2 * (x1 - x0) + (y1 - y0)) / perimeter, 1];

  return (
    <LazyMotion features={loadFeatures} strict>
      <svg
        aria-hidden
        className={cn("pointer-events-none absolute overflow-visible text-primary", rectangleClassName)}
        style={{ left: -PAD_X, top: -PAD_Y }}
        width={box.w}
        height={box.h}
      >
        <m.rect
          x={1}
          y={1}
          width={box.w - 2}
          height={box.h - 2}
          rx={8}
          fill="none"
          stroke="currentColor"
          strokeWidth={2.25}
          strokeLinecap="round"
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={DRAW}
        />
      </svg>
      {!reduce && !penDone && (
        <m.span
          aria-hidden
          className={cn("pointer-events-none absolute left-0 top-0 text-primary", pointerClassName)}
          initial={{ opacity: 0, x: x0 - NIB.x, y: y0 - NIB.y }}
          animate={{
            opacity: [0, 1, 1, 0],
            x: [x0, x1, x1, x0, x0].map((x) => x - NIB.x),
            y: [y0, y0, y1, y1, y0].map((y) => y - NIB.y),
          }}
          transition={{ ...DRAW, times, opacity: { duration: DRAW.duration, times: [0, 0.08, 0.9, 1] } }}
          onAnimationComplete={() => setPenDone(true)}
        >
          <Pen className="size-5" />
        </m.span>
      )}
    </LazyMotion>
  );
}
