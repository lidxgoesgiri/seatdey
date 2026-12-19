import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

const neutral = "border-border bg-card text-foreground"
const muted = "border-border bg-background text-muted-foreground"
const fail = "border-fail-glyph/35 bg-fail-bg text-fail"

const badgeVariants = cva(
  "group/badge inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border px-2.5 py-0.5 text-xs leading-5 font-medium whitespace-nowrap transition-colors duration-(--dur-fast) [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        default: neutral,
        muted,
        primary: "border-primary/35 bg-accent text-accent-foreground",
        fits: "border-fits-glyph/35 bg-fits-bg text-fits",
        risk: "border-risk-glyph/35 bg-risk-bg text-risk",
        fail,
        unknown: "border-unknown-glyph/35 bg-unknown-bg text-unknown",
        // Names from before the restyle, kept so existing callers keep working.
        outline: neutral,
        secondary: muted,
        destructive: fail,
        ghost: "border-transparent bg-transparent text-muted-foreground",
        link: "border-transparent bg-transparent text-primary underline underline-offset-4",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
