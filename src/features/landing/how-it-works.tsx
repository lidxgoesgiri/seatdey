"use client";

import { useRef } from "react";
import { useApp } from "@/components/providers";
import type { MarkKind, MarkTone } from "@/components/site/rough-mark";
import { ScrambleText } from "@/components/site/scramble-text";
import { Badge } from "@/components/ui/badge";
import { SECTION, SectionHead } from "@/features/landing/section";
import { useMediaQuery } from "@/hooks/use-media-query";
import { easeOutCubic, lerp, PINNABLE, rangeProgress, useScrollProgress } from "@/lib/scroll-scrub";
import { cn } from "@/lib/utils";

// The key word of each step: the course (boxed; mx-1 keeps the box off the next word), the grades, and what fits, in the
// verdict's green. Underlined, not circled: the English mark holds "fits," with its comma.
const MARKS: { kind: MarkKind; tone: MarkTone; className?: string }[] = [
  { kind: "box", tone: "primary", className: "mx-1" },
  { kind: "underline", tone: "primary" },
  { kind: "underline", tone: "fits" },
];
// Each step lights up over its own slice of the pin.
const STEP_GAP = 0.3;
const STEP_SPAN = 0.22;

/** Section 03. On desktop it pins and the three steps light up in turn along a progress line; elsewhere all three are lit. */
export function HowSection() {
  const { t } = useApp();
  const h = t.landing.how;
  const ref = useRef<HTMLElement>(null);
  const pinned = useScrollProgress(ref, { pin: true, pinLength: "120%" });
  const desktop = useMediaQuery(PINNABLE);
  const p = desktop ? pinned : 1;
  const lit = h.steps.map((_, i) => easeOutCubic(rangeProgress(p, i * STEP_GAP, i * STEP_GAP + STEP_SPAN)));
  const current = Math.max(1, lit.filter((v) => v >= 0.5).length);

  return (
    <section ref={ref} aria-labelledby="how-title" className={cn(SECTION, "lg:items-center lg:py-16")}>
      <SectionHead id="how-title" kicker="03" parts={[{ text: h.title }]} className="lg:col-span-5">
        {/* How much of the pinned story is left. Its line is kept from the server render on, so the centred heading never jumps. */}
        <p aria-hidden className={cn("mt-4 hidden font-mono text-sm text-muted-foreground tabular-nums lg:block", !desktop && "lg:invisible")}>
          {current} / {h.steps.length}
        </p>
      </SectionHead>
      <div className="relative lg:col-span-7 lg:pl-10">
        <span aria-hidden className="absolute inset-y-4 left-3 hidden w-0.5 overflow-hidden rounded-full bg-border lg:block">
          <span className="block size-full origin-top bg-primary" style={p < 1 ? { transform: `scaleY(${p.toFixed(3)})` } : undefined} />
        </span>
        <ol className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
          {h.steps.map((step, i) => (
            <li
              key={i}
              className="rounded-card border bg-card p-5"
              style={p < 1 ? { opacity: lerp(0.35, 1, lit[i]), transform: `translateX(${lerp(16, 0, lit[i]).toFixed(1)}px)` } : undefined}
            >
              <Badge variant="primary" className="font-mono">
                {i + 1}
              </Badge>
              <h3 className="mt-3 text-base font-medium">
                <ScrambleText
                  parts={[
                    { text: step.title.before },
                    { text: step.title.marked, mark: { ...MARKS[i % MARKS.length], show: lit[i] >= 0.95 } },
                    { text: step.title.after ?? "" },
                  ]}
                />
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
