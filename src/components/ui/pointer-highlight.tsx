"use client";

import dynamic from "next/dynamic";
import { useRef } from "react";
import { cn } from "@/lib/utils";

// The drawing (Motion) loads after hydration in its own chunk, so the headline adds no JavaScript to first load (PRD §6.8).
const PenMark = dynamic(() => import("./pointer-highlight-mark").then((mod) => mod.PenMark), { ssr: false });

/**
 * Aceternity UI "Pointer Highlight", redrawn as SeatDey's teacher's pen (PRD §6.6 #8): a box is drawn once
 * around the words, the way a marker rings the answer on an exam paper.
 * SeatDey changes: inline spans (valid inside a heading); the box is an SVG stroke drawn with stroke-dashoffset
 * instead of animating width and height (PRD §6.6 rule 2); a pen whose nib follows the stroke instead of a mouse
 * pointer; Motion loaded lazily; measured after web fonts settle; reduced motion gets the finished box, no pen.
 */
export function PointerHighlight({
  children,
  rectangleClassName,
  pointerClassName,
  containerClassName,
}: {
  children: React.ReactNode;
  rectangleClassName?: string;
  pointerClassName?: string;
  containerClassName?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  return (
    <span ref={ref} className={cn("relative inline-block", containerClassName)}>
      {children}
      <PenMark target={ref} rectangleClassName={rectangleClassName} pointerClassName={pointerClassName} />
    </span>
  );
}
