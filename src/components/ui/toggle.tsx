"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Toggle as TogglePrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

const toggleVariants = cva(
  "group/toggle inline-flex items-center justify-center gap-1 rounded-control text-sm font-medium whitespace-nowrap transition-[background-color,border-color,color,transform] duration-(--dur-fast) ease-out select-none active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45 aria-invalid:border-destructive data-[state=on]:bg-primary data-[state=on]:text-primary-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-transparent hover:bg-foreground/5",
        outline: "border border-input bg-transparent hover:bg-foreground/5",
        // SeatDey choice: a chosen option fills with the brand ink, as the step chips always did (PRD §6.6 #2).
        choice:
          "border border-input bg-card text-foreground hover:bg-accent hover:text-accent-foreground data-[state=on]:border-primary data-[state=on]:hover:bg-primary-hover data-[state=on]:hover:text-primary-foreground",
      },
      size: {
        default: "min-h-11 min-w-11 px-3",
        sm: "min-h-11 min-w-11 px-2.5",
        lg: "min-h-12 min-w-12 px-4",
        touch: "min-h-11 min-w-11 px-4 text-[0.9375rem]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Toggle({
  className,
  variant = "default",
  size = "default",
  ...props
}: React.ComponentProps<typeof TogglePrimitive.Root> &
  VariantProps<typeof toggleVariants>) {
  return (
    <TogglePrimitive.Root
      data-slot="toggle"
      className={cn(toggleVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Toggle, toggleVariants }
