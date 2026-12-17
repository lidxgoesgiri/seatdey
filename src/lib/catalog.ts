import { SUBJECTS, type Requirement, type Source } from "@/contracts";
import type { Dataset } from "@/engine";

export const subjectName = (id: string) => SUBJECTS.find((s) => s.id === id)?.name ?? id;

const groupText = (pick: number, from: string[]) => `${pick} of ${from.map(subjectName).join(", ")}`;

/** How many of the three UTME subjects besides English the rule leaves to the candidate. */
export const freeChoices = (utme: Requirement["utme"]) =>
  3 - utme.required.filter((s) => s !== "english").length - utme.oneOf.reduce((n, g) => n + g.pick, 0);

export const anyOther = (n: number) => `any ${n} other subject${n === 1 ? "" : "s"}`;

/**
 * A UTME rule as the four subjects a candidate writes: English, each required subject, each "N of …" group,
 * then any free choice. Groups never repeat a required subject, the same way the engine counts them.
 */
export function utmeParts(utme: Requirement["utme"]): string[] {
  const required = utme.required.filter((s) => s !== "english");
  const free = freeChoices(utme);
  return [
    "English Language",
    ...required.map(subjectName),
    ...utme.oneOf.map((g) => groupText(g.pick, g.from.filter((s) => s !== "english" && !required.includes(s)))),
    ...(free > 0 ? [anyOther(free)] : []),
  ];
}

/** "5 credits in one sitting, including English Language + Mathematics + 2 of Physics, Chemistry, Biology". */
export function olevelText(olevel: Requirement["olevel"]): string {
  const credits = olevel.sittingOptions.map((o) => `${o.minCredits} credits in ${o.maxSittings === 1 ? "one sitting" : "up to two sittings"}`).join(" or ");
  const required = olevel.required.map((r) => r.subject);
  const parts = [...required.map(subjectName), ...olevel.oneOf.map((g) => groupText(g.pick, g.from.filter((s) => !required.includes(s))))];
  return parts.length ? `${credits}, including ${parts.join(" + ")}` : credits;
}

export type RequirementStatus = "Verified" | "One source" | "Sources disagree" | "Can't tell";

export const verifiedSource = (s: Source) => s.kind === "official" && s.secondCheck?.agrees === true;

/** Same reading as the engine: conflicts make it unsure, a missing second check makes it a risk. */
export function requirementStatus(r: Requirement | null): RequirementStatus {
  if (!r) return "Can't tell";
  if (r.conflicts.length) return "Sources disagree";
  return verifiedSource(r.utme.source) && verifiedSource(r.olevel.source) ? "Verified" : "One source";
}

/** Plain-language meaning of each status, with what the candidate should do about it. */
export const STATUS_MEANING: Record<RequirementStatus, string> = {
  Verified: "Two official sources say the same thing.",
  "One source": "Only one official source confirmed it. Check JAMB IBASS before you register.",
  "Sources disagree": "Official sources say different things, so we can't say for sure. Check JAMB IBASS and the university's website.",
  "Can't tell": "We couldn't confirm this course's requirements yet, so we don't judge it. Check JAMB IBASS.",
};

export function findProgramme(data: Dataset, id: string) {
  for (const institution of data.institutions) {
    const programme = institution.programmes.find((p) => p.id === id);
    if (programme) return { programme, institution, field: data.fields.find((f) => f.id === programme.fieldId) };
  }
  return undefined;
}

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** When the requirement sources were read, as "16 Dec 2026" or "16–17 Dec 2026". */
export function sourcesRead(data: Dataset): string | undefined {
  const dates = data.institutions
    .flatMap((i) => i.programmes)
    .flatMap((p) => (p.requirement ? [p.requirement.utme.source, p.requirement.olevel.source, p.requirement.postUtme?.source] : []))
    .flatMap((s) => (s ? [s.accessed] : []))
    .sort();
  if (!dates.length) return undefined;
  const [first, last] = [new Date(dates[0]), new Date(dates[dates.length - 1])];
  if (dates[0] === dates[dates.length - 1]) return day.format(first);
  const sameMonth = dates[0].slice(0, 7) === dates[dates.length - 1].slice(0, 7);
  return sameMonth ? `${first.getUTCDate()}–${day.format(last)}` : `${day.format(first)} – ${day.format(last)}`;
}

/** Applicants per available place in a Field, from JAMB's published figures; undefined when not published. */
export function demandPerPlace(data: Dataset, fieldId: string): { ratio: number; cycle: number } | undefined {
  const d = data.fields.find((f) => f.id === fieldId)?.demand;
  return d?.quota ? { ratio: d.applications / d.quota, cycle: d.cycle } : undefined;
}
