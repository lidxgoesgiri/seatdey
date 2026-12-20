import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

// One quiet button style; "outline" is its older name and stays for existing callers.
const secondary =
  "border-input bg-card text-foreground hover:bg-background aria-expanded:bg-background"
// SeatDey sizes: every tap target is at least 44 px (PRD §6.7); the small shadcn sizes map onto these.
const regular = "min-h-11 px-4 text-[0.9375rem]"
const small = "min-h-11 px-3 text-sm"
const large = "min-h-12 px-6 text-base"
const icon = "size-11"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 rounded-control border border-transparent bg-clip-padding font-medium whitespace-nowrap transition-[background-color,border-color,color,transform,opacity] duration-(--dur-fast) ease-out select-none active:not-aria-[haspopup]:scale-[0.97] disabled:pointer-events-none disabled:opacity-45 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary-hover",
        secondary,
        outline: secondary,
        // A tint of the ink, so the hover shows on the page and on cards alike.
        ghost:
          "text-foreground hover:bg-foreground/5 aria-expanded:bg-foreground/5",
        // White in light; dark ink on dark mode's light red (white there reads 2.4:1).
        destructive: "bg-destructive text-primary-foreground hover:bg-destructive/90",
        link: "text-primary underline underline-offset-4 hover:decoration-2",
      },
      size: {
        default: regular,
        touch: regular,
        xs: small,
        sm: small,
        lg: large,
        cta: large,
        icon,
        "icon-xs": icon,
        "icon-sm": icon,
        "icon-lg": "size-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
