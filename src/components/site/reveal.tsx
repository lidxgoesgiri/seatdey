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
    node.dataset.reveal = "armed";
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        node.dataset.reveal = "in";
        observer.disconnect();
      },
      { threshold: 0.4 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return <div ref={ref} {...props} />;
}
