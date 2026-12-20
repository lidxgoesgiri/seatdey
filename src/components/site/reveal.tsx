"use client";

import { useEffect, useRef } from "react";

/**
 * Sets data-reveal="in" the first time the element is 40% on screen, so CSS can play a one-time entrance
 * (PRD §6.6 #12). The element is only hidden ("armed") once JavaScript runs, so without it nothing disappears.
 */
export function Reveal(props: React.ComponentProps<"div">) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    // Never armed under reduced motion or without IntersectionObserver: nothing may wait hidden for a scroll.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      node.dataset.reveal = "in";
      return;
    }
    node.dataset.reveal = "armed";
    const observer = new IntersectionObserver(
      ([entry]) => {
        // 40% of the element, or 40% of the screen for elements too tall to ever be 40% visible.
        if (entry.intersectionRatio < 0.4 && entry.intersectionRect.height < window.innerHeight * 0.4) return;
        node.dataset.reveal = "in";
        observer.disconnect();
      },
      { threshold: [0, 0.1, 0.2, 0.3, 0.4] },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return <div ref={ref} {...props} />;
}
