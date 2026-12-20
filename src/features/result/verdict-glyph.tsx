import type { Outcome, Reason } from "@/contracts";
import { cn } from "@/lib/utils";

export type GlyphStatus = Reason["status"];

export const OUTCOME_STATUS: Record<Outcome, GlyphStatus> = {
  FITS: "pass",
  AT_RISK: "risk",
  DOES_NOT_FIT: "fail",
  CANT_TELL: "unknown",
};

const COLOR: Record<GlyphStatus, string> = {
  pass: "var(--fits-glyph)",
  risk: "var(--risk-glyph)",
  fail: "var(--fail-glyph)",
  unknown: "var(--unknown-glyph)",
  info: "var(--primary)",
};

/**
 * Status is never colour alone: each one has its own shape (PRD §6.3, after Linear's status icons).
 * `label` is required, so every glyph is named in the reader's language (`t.result.glyph`, `t.common.verdict`, …).
 */
export function VerdictGlyph({ status, className, label }: { status: GlyphStatus; className?: string; label: string }) {
  const c = COLOR[status];
  return (
    <svg viewBox="0 0 24 24" className={cn("size-5 shrink-0", className)} role="img" aria-label={label}>
      {status === "pass" && (
        <>
          <circle cx="12" cy="12" r="10" fill={c} />
          {/* --card is white in light and near-black in dark, where the glyph fills turn pale: the tick keeps its contrast. */}
          <path className="glyph-draw" d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="var(--card)" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {status === "risk" && (
        <>
          <circle cx="12" cy="12" r="9.25" fill="none" stroke={c} strokeWidth="2" />
          <path d="M12 2.75a9.25 9.25 0 0 0 0 18.5z" fill={c} />
        </>
      )}
      {status === "fail" && (
        <>
          <circle cx="12" cy="12" r="10" fill={c} />
          <path d="M8.5 8.5l7 7M15.5 8.5l-7 7" stroke="var(--card)" strokeWidth="2.25" strokeLinecap="round" />
        </>
      )}
      {status === "unknown" && (
        <>
          <circle cx="12" cy="12" r="9.25" fill="none" stroke={c} strokeWidth="2" strokeDasharray="3.2 2.6" />
          <path d="M9.6 9.4a2.5 2.5 0 1 1 3.3 2.4c-.6.2-.9.7-.9 1.3v.4" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" />
          <circle cx="12" cy="16.9" r="1.2" fill={c} />
        </>
      )}
      {status === "info" && (
        <>
          <circle cx="12" cy="12" r="9.25" fill="none" stroke={c} strokeWidth="2" />
          <path d="M12 11v5.5" stroke={c} strokeWidth="2.25" strokeLinecap="round" />
          <circle cx="12" cy="7.6" r="1.3" fill={c} />
        </>
      )}
    </svg>
  );
}
