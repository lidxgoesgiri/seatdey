import * as React from "react"

import { cn } from "@/lib/utils"

// text-base at every width: under 16px, iOS Safari zooms on focus (PRD §6.3).
function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-16 w-full rounded-inset border border-input bg-card px-3.5 py-3 text-base leading-relaxed text-foreground transition-[border-color,background-color] duration-(--dur-fast) ease-out placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-45 aria-invalid:border-destructive",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
