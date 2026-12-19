import * as React from "react"

import { cn } from "@/lib/utils"

// text-base at every width: under 16px, iOS Safari zooms on focus (PRD §6.3).
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "min-h-11 w-full min-w-0 rounded-control border border-input bg-card px-3 py-2 text-base text-foreground transition-[border-color,background-color] duration-(--dur-fast) ease-out file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-45 aria-invalid:border-destructive",
        className
      )}
      {...props}
    />
  )
}

export { Input }
