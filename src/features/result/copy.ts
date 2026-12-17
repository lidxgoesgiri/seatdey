import type { Outcome, Reason } from "@/contracts";
import { subjectName } from "@/lib/catalog";

export const REGISTRATION_CLOSES = "17 Jan 2027";

/** "What you can do now" phrasing per Reason, PRD §5.7: UTME problems can still be fixed before registration closes. */
export function nextStep(r: Reason): string {
  const deadline = `before registration closes on ${REGISTRATION_CLOSES}`;
  if (r.code === "UTME_REQUIRED_MISSING" && r.subjects?.length)
    return `Add ${r.subjects.map(subjectName).join(" and ")} to your UTME subjects ${deadline}.`;
  if (r.area === "utme" && r.status === "fail") return `${r.text.replace(/\.$/, "")} ${deadline}.`;
  return r.text;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** No score yet (UTME not written): the engine only states the target, so nothing about the score was checked. */
const scoreNotChecked = (reasons: Reason[]) => reasons.some((r) => r.code === "SCORE_TARGET");

/** Outcome labels and supporting lines, PRD §5.7. */
export function outcomeCopy(outcome: Outcome, reasons: Reason[]): { label: string; line: string } {
  const notMet = reasons.filter((r) => r.status === "fail").length;
  const toCheck = reasons.filter((r) => r.status === "risk").length;
  switch (outcome) {
    case "FITS":
      return scoreNotChecked(reasons)
        ? { label: "Fits", line: "Your subjects and grades meet the published minimums. Your UTME score isn't checked yet: see the score you need below." }
        : { label: "Fits", line: "You meet the published minimums for this course. This is not an admission offer." };
    case "AT_RISK":
      return { label: "At risk", line: `You meet most minimums, but ${plural(toCheck, "thing needs", "things need")} attention.` };
    case "DOES_NOT_FIT":
      return { label: "Does not fit", line: `${plural(notMet, "requirement")} not met. Here's what you can still change.` };
    case "CANT_TELL":
      return { label: "Can't tell", line: "We don't have verified requirements for this course yet." };
  }
}

/** The bold line under a "Fits" verdict: never claims more than was checked. */
export const fitsNote = (reasons: Reason[]) =>
  scoreNotChecked(reasons) ? "Subjects and grades only — not an admission offer." : "Meets published minimums — not an admission offer.";

export function reasonCounts(reasons: Reason[]): string {
  const n = (s: Reason["status"][]) => reasons.filter((r) => s.includes(r.status)).length;
  return [
    ...[
      [n(["fail"]), "not met"],
      [n(["risk", "unknown"]), "to check"],
      [n(["pass"]), "met"],
    ]
      .filter(([count]) => count)
      .map(([count, label]) => `${count} ${label}`),
    ...(scoreNotChecked(reasons) ? ["UTME score not checked yet"] : []),
  ].join(" · ");
}

export const AREA_TITLE: Record<Reason["area"], string> = {
  utme: "UTME subjects",
  olevel: "O'level",
  score: "UTME score",
  consideration: "Special consideration",
  conflict: "Sources disagree",
};
