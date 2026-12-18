"use client";

import dynamic from "next/dynamic";
import { useId, useState } from "react";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";

// Phones have no hover, so they get the plain grid and never download Motion for this effect.
const HoverHighlight = dynamic(() => import("./card-hover-highlight").then((mod) => mod.HoverHighlight), { ssr: false });

/**
 * Aceternity UI "Card Hover Effect": a tint slides to the card under the pointer.
 * SeatDey changes: renders any card, follows keyboard focus too, loads Motion lazily and only where hover exists
 * (PRD §6.6, §6.8), and lets MotionConfig drop the slide for reduced motion while the fade stays.
 */
export function HoverEffect<T>({
  items,
  itemKey,
  renderItem,
  id,
  className,
}: {
  items: T[];
  itemKey: (item: T) => string;
  renderItem: (item: T) => React.ReactNode;
  id?: string;
  className?: string;
}) {
  const [active, setActive] = useState<number | null>(null);
  const layoutId = useId();
  const canHover = useMediaQuery("(hover: hover) and (pointer: fine)");

  return (
    <ul id={id} className={cn("grid gap-3 sm:grid-cols-2", className)} onMouseLeave={() => setActive(null)}>
      {items.map((item, idx) => (
        <li key={itemKey(item)} className="relative" onMouseEnter={() => setActive(idx)} onFocus={() => setActive(idx)} onBlur={() => setActive(null)}>
          {canHover && <HoverHighlight show={active === idx} layoutId={layoutId} />}
          <div className="relative h-full">{renderItem(item)}</div>
        </li>
      ))}
    </ul>
  );
}
