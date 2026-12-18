"use client";

import { AnimatePresence, LazyMotion, MotionConfig } from "motion/react";
import * as m from "motion/react-m";

const loadFeatures = () => import("@/lib/motion-features").then((mod) => mod.default);

/** The sliding tint of HoverEffect, in its own chunk so only devices that can hover download Motion (PRD §6.8). */
export function HoverHighlight({ show, layoutId }: { show: boolean; layoutId: string }) {
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={loadFeatures} strict>
        <AnimatePresence>
          {show && (
            <m.span
              aria-hidden
              layoutId={layoutId}
              className="absolute -inset-1.5 block rounded-2xl bg-accent"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: 0.15 } }}
              exit={{ opacity: 0, transition: { duration: 0.15, delay: 0.2 } }}
            />
          )}
        </AnimatePresence>
      </LazyMotion>
    </MotionConfig>
  );
}
