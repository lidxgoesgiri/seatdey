import { cn } from "@/lib/utils";

type Variant = "filled" | "empty" | "yours";

const COLOR: Record<Variant, string> = {
  filled: "var(--seat-filled)",
  empty: "var(--seat-empty)",
  yours: "var(--fits-glyph)",
};

/** The one SeatDey motif: a seat back over a seat. Filled = taken, outline = empty, green with a tick = a seat for you. */
export function SeatGlyph({ variant = "filled", label, className, style }: { variant?: Variant; label?: string; className?: string; style?: React.CSSProperties }) {
  const color = COLOR[variant];
  const fill = variant === "empty" ? "none" : color;
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn("shrink-0", className)}
      style={style}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <rect x="5" y="3" width="14" height="11" rx="4" fill={fill} stroke={color} strokeWidth="1.75" />
      <rect x="3" y="15.5" width="18" height="5" rx="2" fill={fill} stroke={color} strokeWidth="1.75" />
      {variant === "yours" && (
        <path d="M8.75 8.5l2.25 2.25 4.25-4.25" fill="none" stroke="var(--card)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}
