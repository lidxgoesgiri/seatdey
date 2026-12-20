import type { Outcome, Reason, Requirement } from "@/contracts";
import { DICTIONARIES, formatTemplate, type Dictionary } from "@/i18n";
import { subjectName } from "@/lib/catalog";

export const REGISTRATION_CLOSES = "17 Jan 2027";

const DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** An ISO date ("2026-12-16") the way the result and landing pages print dates: "16 Dec 2026". */
export const formatDay = (iso: string) => DAY.format(new Date(iso));

/** Fills a template, then splits it where `{slot}` sits, so the caller can style or mark that one value. */
export function splitTemplate(template: string, vars: Record<string, string | number>, slot: string): [string, string] {
  const [before, after = ""] = formatTemplate(template, vars).split(`{${slot}}`);
  return [before, after];
}

const ENGINE = DICTIONARIES.en.result.engine;
// The engine's note before an alternative's own line (src/engine/index.ts alternativesFor).
const LOWER_CUTOFF = /^Lower cut-off last cycle at (.+?) \((\S+) vs (\S+)\)\. (.+)$/;

/**
 * An engine sentence that states no rule (the "no data" notes, an alternative's cut-off note and "meets" line) in the
 * reader's language. Rule lines, and any sentence the engine rewords, stay exactly as the engine wrote them.
 */
export function engineText(text: string, t: Dictionary = DICTIONARIES.en): string {
  const cut = text.match(LOWER_CUTOFF);
  if (cut) return `${formatTemplate(t.result.engine.lowerCutoff, { school: cut[1], merit: cut[2], target: cut[3] })} ${engineText(cut[4], t)}`;
  const key = (Object.keys(ENGINE) as (keyof typeof ENGINE)[]).find((k) => ENGINE[k] === text);
  return key ? t.result.engine[key] : text;
}

type UtmeRule = Pick<Requirement["utme"], "required" | "oneOf">;

/** "Economics", "Economics or Government", "Economics, Government or History". */
const orList = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} or ${names[names.length - 1]}` : names[0]);

/** The candidate's UTME subjects a course can do without: not required, and not one a "pick N of" group would then be short of. */
function spareSubjects(combination: readonly string[], rule: UtmeRule): string[] {
  const free = combination.filter((s) => !rule.required.includes(s));
  // shortcut: each "pick N of" group is counted on its own, so overlapping groups beside a required subject (none in today's data) could over-suggest; reuse the engine's group matching if one appears.
  return free.filter((s) => rule.oneOf.every((g) => !g.from.includes(s) || free.filter((f) => f !== s && g.from.includes(f)).length >= g.pick));
}

type Steps = Dictionary["result"]["next"];

// Each pattern reads the engine's own wording (src/engine/index.ts); a reworded reason falls back to its text. `below` points at the alternatives, only when one fits.
// `slot` names the value the result page circles: the score, grade or subject to aim for.
// `oneSitting` replaces the step when the course takes every credit from one sitting, where a lone resit doesn't count.
const ACTIONS: Partial<
  Record<
    string,
    { read: RegExp; step: keyof Steps; oneSitting?: keyof Steps; slot: string; vars: (m: RegExpMatchArray) => Record<string, string>; below?: keyof Steps }
  >
> = {
  SCORE_BELOW_NATIONAL: { read: /national minimum of (\d+)/, step: "national", slot: "min", vars: ([, min]) => ({ min }) },
  SCORE_BELOW_POSTUTME: { read: /scored (\d+) or more/, step: "postUtme", slot: "min", vars: ([, min]) => ({ min }), below: "belowScore" },
  OLEVEL_GRADE_LOW: {
    read: /^You need at least (\S+) in (.+); your best grade is/,
    step: "grade",
    oneSitting: "gradeOneSitting",
    slot: "grade",
    vars: ([, grade, subject]) => ({ grade, subject }),
    below: "belowGrades",
  },
  OLEVEL_REQUIRED_MISSING: { read: /^(.+) is missing from your O'level results/, step: "missing", oneSitting: "missingOneSitting", slot: "subject", vars: ([, subject]) => ({ subject }), below: "belowGrades" },
};

/**
 * "What you can do now" phrasing per Reason, PRD §5.7: UTME problems can still be fixed before registration closes.
 * `othersFit`: a course listed below fits or might fit, so a step may send the candidate there.
 * `oneSitting`: the course takes every credit from one sitting, so an O'level step asks for a whole new sitting.
 * Returns `[before, value, after]` around the value worth circling, or `[text]` when there is none.
 */
export function nextStepParts(
  r: Reason,
  combination: readonly string[] = [],
  rule?: UtmeRule,
  othersFit = false,
  t: Dictionary = DICTIONARIES.en,
  oneSitting = false,
): [before: string, value?: string, after?: string] {
  const steps = t.result.next;
  const date = REGISTRATION_CLOSES;
  if (r.code === "UTME_REQUIRED_MISSING" && r.subjects?.length) {
    const needed = r.subjects.map(subjectName).join(" and ");
    // UTME is English plus three subjects, so once three are chosen the missing one has to replace another.
    const spare = combination.length >= 3 && rule ? spareSubjects(combination, rule) : [];
    const [before, after] = spare.length
      ? splitTemplate(steps.replace, { spare: orList(spare.map(subjectName)), date }, "needed")
      : splitTemplate(steps.add, { date }, "needed");
    return [before, needed, after];
  }
  if (r.area === "utme" && r.status === "fail") return [formatTemplate(steps.utme, { rule: r.text.replace(/\.$/, ""), date })];
  const action = ACTIONS[r.code];
  const read = action && r.text.match(action.read);
  if (!action || !read) return [engineText(r.text, t)];
  const { [action.slot]: value, ...vars } = action.vars(read);
  // The slot survives the first fill, so the step can sit inside the sentence before the split.
  const step = formatTemplate(steps[(oneSitting && action.oneSitting) || action.step], vars);
  const [before, after] = othersFit && action.below
    ? splitTemplate(steps.orBelow, { step, below: steps[action.below] }, action.slot)
    : splitTemplate(steps.alone, { step }, action.slot);
  return [before, value, after];
}

/** The step as one line; see `nextStepParts`. */
export function nextStep(...args: Parameters<typeof nextStepParts>): string {
  return nextStepParts(...args).join("");
}

const plural = (n: number, forms: { one: string; many: string }) => formatTemplate(n === 1 ? forms.one : forms.many, { n });

/** No score yet (UTME not written): the engine only states the target, so nothing about the score was checked. */
const scoreNotChecked = (reasons: Reason[]) => reasons.some((r) => r.code === "SCORE_TARGET");

/** Outcome labels and supporting lines, PRD §5.7. */
export function outcomeCopy(outcome: Outcome, reasons: Reason[], t: Dictionary = DICTIONARIES.en): { label: string; line: string } {
  const label = t.common.verdict[outcome];
  const lines = t.result.line;
  switch (outcome) {
    case "FITS":
      return { label, line: scoreNotChecked(reasons) ? lines.fitsNoScore : lines.fits };
    case "AT_RISK":
      return { label, line: plural(reasons.filter((r) => r.status === "risk").length, lines.atRisk) };
    case "DOES_NOT_FIT":
      return { label, line: plural(reasons.filter((r) => r.status === "fail").length, lines.doesNotFit) };
    case "CANT_TELL":
      return { label, line: lines.cantTell };
  }
}

/** The bold line under a "Fits" verdict: never claims more than was checked. */
export const fitsNote = (reasons: Reason[], t: Dictionary = DICTIONARIES.en) =>
  scoreNotChecked(reasons) ? t.result.fitsNote.noScore : t.result.fitsNote.scored;

export function reasonCounts(reasons: Reason[], t: Dictionary = DICTIONARIES.en): string {
  const n = (s: Reason["status"][]) => reasons.filter((r) => s.includes(r.status)).length;
  const counts = t.result.counts;
  return [
    ...(
      [
        [n(["fail"]), counts.notMet],
        [n(["risk", "unknown"]), counts.toCheck],
        [n(["pass"]), counts.met],
      ] as const
    )
      .filter(([count]) => count)
      .map(([count, template]) => formatTemplate(template, { n: count })),
    ...(scoreNotChecked(reasons) ? [counts.noScore] : []),
  ].join(" · ");
}
