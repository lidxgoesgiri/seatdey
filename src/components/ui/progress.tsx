"use client"

import * as React from "react"
import { Progress as ProgressPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

function Progress({
  className,
  value,
  max = 100,
  ...props
}: React.ComponentProps<typeof ProgressPrimitive.Root>) {
  return (
    <ProgressPrimitive.Root
      data-slot="progress"
      value={value}
      max={max}
      className={cn(
        "relative h-1.5 w-full overflow-hidden rounded-full bg-border",
        className
      )}
      {...props}
    >
      {/* scaleX, not width: the fill moves on the compositor. */}
      <ProgressPrimitive.Indicator
        data-slot="progress-indicator"
        className="size-full origin-left bg-primary transition-transform duration-(--dur-base) ease-out"
        style={{ transform: `scaleX(${(value ?? 0) / max})` }}
      />
    </ProgressPrimitive.Root>
  )
}

export { Progress }
