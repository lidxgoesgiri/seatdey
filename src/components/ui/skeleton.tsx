import { cn } from "@/lib/utils"

// The shimmer highlight is a translucent --card sweep, so the bar needs its own fill underneath.
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn("shimmer rounded-control bg-muted", className)}
      {...props}
    />
  )
}

export { Skeleton }
