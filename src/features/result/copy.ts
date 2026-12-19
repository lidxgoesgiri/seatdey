import type { Outcome, Reason, Requirement } from "@/contracts";
import { subjectName } from "@/lib/catalog";

export const REGISTRATION_CLOSES = "17 Jan 2027";

const DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** An ISO date ("2026-12-16") the way the result and landing pages print dates: "16 Dec 2026". */
export const formatDay = (iso: string) => DAY.format(new Date(iso));

type UtmeRule = Pick<Requirement["utme"], "required" | "oneOf">;

/** "Economics", "Economics or Government", "Economics, Government or History". */
const orList = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} or ${names[names.length - 1]}` : names[0]);

/** The candidate's UTME subjects a course can do without: not required, and not one a "pick N of" group would then be short of. */
function spareSubjects(combination: readonly string[], rule: UtmeRule): string[] {
  const free = combination.filter((s) => !rule.required.includes(s));
  // shortcut: each "pick N of" group is counted on its own, so overlapping groups beside a required subject (none in today's data) could over-suggest; reuse the engine's group matching if one appears.
  return free.filter((s) => rule.oneOf.every((g) => !g.from.includes(s) || free.filter((f) => f !== s && g.from.includes(f)).length >= g.pick));
}

// Each pattern reads the engine's own wording (src/engine/index.ts); a reworded reason falls back to its text. `below` points at the alternatives, only when one fits.
const ACTIONS: Partial<Record<string, { read: RegExp; step: (m: RegExpMatchArray) => string; below?: string }>> = {
  SCORE_BELOW_NATIONAL: {
    read: /national minimum of (\d+)/,
    step: ([, min]) => `Aim for ${min} or more in UTME 2027; no university can screen you below it`,
  },
  SCORE_BELOW_POSTUTME: {
    read: /scored (\d+) or more/,
    step: ([, min]) => `Aim for ${min} or more in UTME 2027`,
    below: "screens at your score",
  },
  OLEVEL_GRADE_LOW: {
    read: /^You need at least (\S+) in (.+); your best grade is/,
    step: ([, grade, subject]) => `Get at least ${grade} in ${subject} at a resit (WAEC, NECO or GCE)`,
    below: "your grades fit",
  },
  OLEVEL_REQUIRED_MISSING: {
    read: /^(.+) is missing from your O'level results/,
    step: ([, subject]) => `Add ${subject} at a resit (WAEC, NECO or GCE)`,
    below: "your grades fit",
  },
};

/**
 * "What you can do now" phrasing per Reason, PRD §5.7: UTME problems can still be fixed before registration closes.
 * `othersFit`: a course listed below fits or might fit, so a step may send the candidate there.
 */
export function nextStep(r: Reason, combination: readonly string[] = [], rule?: UtmeRule, othersFit = false): string {
  const deadline = `before registration closes on ${REGISTRATION_CLOSES}`;
  if (r.code === "UTME_REQUIRED_MISSING" && r.subjects?.length) {
    const needed = r.subjects.map(subjectName).join(" and ");
    // UTME is English plus three subjects, so once three are chosen the missing one has to replace another.
    const spare = combination.length >= 3 && rule ? spareSubjects(combination, rule) : [];
    return spare.length
      ? `Replace ${orList(spare.map(subjectName))} with ${needed} in your UTME subjects ${deadline}.`
      : `Add ${needed} to your UTME subjects ${deadline}.`;
  }
  if (r.area === "utme" && r.status === "fail") return `${r.text.replace(/\.$/, "")} ${deadline}.`;
  const action = ACTIONS[r.code];
  const read = action && r.text.match(action.read);
  if (!action || !read) return r.text;
  return othersFit && action.below ? `${action.step(read)}, or pick one of the courses below that ${action.below}.` : `${action.step(read)}.`;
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
        : { label: "Fits", line: "You meet the published minimums for this course." };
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
