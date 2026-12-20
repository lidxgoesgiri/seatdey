// In-progress answers for /check. Kept in memory only; it becomes a Profile when the candidate presses "Check my course".
import { GRADES, type Grade, type Profile, type Requirement } from "@/contracts";
import { formatTemplate } from "@/i18n";
import { check as en } from "@/i18n/en/check";
import { subjectName } from "@/lib/catalog";
import type { ProfileDraft } from "@/server/parse/draft";

export type GradeOrAwaiting = Grade | "awaiting";
export type Exam = Profile["olevel"]["sittings"][number]["exam"];
export type DraftSitting = { exam: Exam; grades: Record<string, GradeOrAwaiting | undefined> };
export type Draft = {
  programmeId?: string;
  combination: string[];
  sittings: DraftSitting[];
  scoreStatus: "planned" | "written";
  score: string;
  /** A read message named two exams but its grades sit in one sitting: held until split, or said to be one sitting. */
  examsToSplit?: boolean;
};
/** A field that needs an answer; errorText words it when shown, so a language switch rewords errors on screen. */
export type StepError = { field: string };

export const STEPS = 5; // 1 course · 2 UTME subjects · 3 O'level · 4 UTME score · 5 review

export const emptyDraft = (): Draft => ({ combination: [], sittings: [{ exam: "WAEC", grades: {} }], scoreStatus: "planned", score: "" });

export function fromProfile(p: Profile): Draft {
  const sittings: DraftSitting[] = p.olevel.sittings.map((s) => ({ exam: s.exam, grades: Object.fromEntries(s.grades.map((g) => [g.subject, g.grade])) }));
  if (!sittings.length) sittings.push({ exam: "WAEC", grades: {} });
  for (const subject of p.olevel.awaiting) sittings[sittings.length - 1].grades[subject] = "awaiting";
  return {
    programmeId: p.target.programmeId,
    combination: [...p.utme.combination],
    sittings,
    scoreStatus: p.utme.status,
    score: p.utme.score?.toString() ?? "",
  };
}

/** Assumes every step validates; call validateStep first. */
export function toProfile(d: Draft): Profile {
  const awaiting = new Set<string>();
  const sittings = d.sittings
    .map((s) => ({
      exam: s.exam,
      grades: Object.entries(s.grades).flatMap(([subject, grade]) => {
        if (grade === "awaiting") awaiting.add(subject);
        return grade && grade !== "awaiting" ? [{ subject, grade }] : [];
      }),
    }))
    .filter((s) => s.grades.length);
  return {
    utme: {
      combination: d.combination as [string, string, string],
      status: d.scoreStatus,
      score: d.scoreStatus === "written" ? Number(d.score) : undefined,
    },
    olevel: { sittings, awaiting: [...awaiting] },
    target: { programmeId: d.programmeId ?? "" },
  };
}

export function validateStep(step: number, d: Draft): StepError[] {
  switch (step) {
    case 1:
      return d.programmeId ? [] : [{ field: "course" }];
    case 2:
      return d.combination.length === 3 ? [] : [{ field: "subjects" }];
    case 3: {
      const rows = d.sittings.flatMap((s, i) => Object.entries(s.grades).map(([subject, grade]) => ({ i, subject, grade })));
      if (!rows.length) return [{ field: "olevel" }];
      const missing = rows.filter((r) => !r.grade).map((r) => ({ field: `grade-${r.i}-${r.subject}` }));
      // Merged into one sitting, two exams' grades can pass a one-sitting rule they fail; an empty second sitting splits nothing.
      const filled = d.sittings.filter((s) => Object.values(s.grades).some(Boolean)).length;
      return d.examsToSplit && filled < 2 ? [...missing, { field: "sittings" }] : missing;
    }
    case 4: {
      if (d.scoreStatus === "planned") return [];
      const n = Number(d.score);
      return d.score.trim() !== "" && Number.isInteger(n) && n >= 0 && n <= 400 ? [] : [{ field: "score" }];
    }
    default:
      return [];
  }
}

type ErrorWords = typeof en.errors;

/** A step error's words. A grade row's field ends with its subject id ("grade-0-physics"), which the words name. */
export function errorText(field: string, words: ErrorWords = en.errors): string {
  const row = /^grade-\d+-(.+)$/.exec(field);
  return row ? formatTemplate(words.grade, { subject: subjectName(row[1]) }) : words[field as Exclude<keyof ErrorWords, "grade">];
}

/** First visit to the O'level step: list English, Mathematics and the course's required subjects so only grades need tapping. */
export function withDefaultRows(d: Draft, requiredSubjects: string[]): Draft {
  if (d.sittings.some((s) => Object.keys(s.grades).length)) return d;
  const rows = [...new Set(["english", "mathematics", ...requiredSubjects])];
  return { ...d, sittings: [{ ...d.sittings[0], grades: Object.fromEntries(rows.map((s) => [s, undefined])) }, ...d.sittings.slice(1)] };
}

/**
 * The step 3 credit count, as the engine reads it: sittings add up only where the course takes that many, so a
 * one-sitting course counts its best single sitting, and two sittings are held to the two-sitting minimum (often 6).
 * `counts` leaves out a credit the school doesn't accept.
 */
export function creditProgress(d: Draft, ol: Requirement["olevel"], counts: (subject: string) => boolean = () => true) {
  const credit = (subject: string, g: GradeOrAwaiting | undefined) => !!g && g !== "awaiting" && GRADES.indexOf(g) <= GRADES.indexOf("C6") && counts(subject);
  const filled = d.sittings.filter((s) => Object.values(s.grades).some((g) => g && g !== "awaiting"));
  const allowed = ol.sittingOptions.filter((o) => o.maxSittings >= Math.max(filled.length, 1));
  const across = new Set(filled.flatMap((s) => Object.entries(s.grades).filter(([subject, g]) => credit(subject, g)).map(([subject]) => subject))).size;
  const bestOne = Math.max(0, ...filled.map((s) => Object.entries(s.grades).filter(([subject, g]) => credit(subject, g)).length));
  return {
    credits: allowed.length ? across : bestOne,
    need: Math.min(...(allowed.length ? allowed : ol.sittingOptions).map((o) => o.minCredits)),
  };
}

/** The first step that still has problems, or STEPS (review) when everything is answered. */
export const firstOpenStep = (d: Draft) => [1, 2, 3, 4].find((s) => validateStep(s, d).length) ?? STEPS;

/** What the form holds once a typed message is read. Every grade lands in one sitting, so two exams must be split. */
export function draftFromParse(p: ProfileDraft, warnings: string[] = []): Draft {
  const grades: Record<string, GradeOrAwaiting | undefined> = Object.fromEntries(p.olevel.grades.map((g) => [g.subject, g.grade]));
  for (const s of p.olevel.awaiting) grades[s] = "awaiting";
  return {
    programmeId: p.target.programmeId,
    combination: p.utme.combination.filter((s) => s !== "english").slice(0, 3),
    sittings: [{ exam: p.olevel.exam ?? "WAEC", grades }],
    scoreStatus: p.utme.score !== undefined ? "written" : p.utme.status,
    score: p.utme.score?.toString() ?? "",
    examsToSplit: namesTwoExams(warnings),
  };
}

// The rules reader's warning when a message names two exams (src/server/parse/rules.ts).
const TWO_EXAMS = "More than one exam was mentioned";
export const namesTwoExams = (warnings: string[]) => warnings.some((w) => w.startsWith(TWO_EXAMS));

/** The step a read message opens on: two exams' grades arrive in one sitting, so they go to O'level before the review. */
export const entryStepAfterParse = (warnings: string[], d: Draft) => Math.min(firstOpenStep(d), namesTwoExams(warnings) ? 3 : STEPS);

// The readers' warning when a course is named but not which school (resolveTarget in src/server/parse/rules.ts).
const COURSE_WITHOUT_SCHOOL = "We found the course but not the school";

/** True when a read message names no course we cover; a course offered at several schools has its own warning. */
export const foundNoCourse = (warnings: string[], d: Draft) => !d.programmeId && !warnings.some((w) => w.startsWith(COURSE_WITHOUT_SCHOOL));

// The other warnings the readers send (src/server/parse/rules.ts and index.ts).
const TOO_MANY_SUBJECTS = "More than three UTME subjects";
const APPEARED_TWICE = /^(.+) appeared twice\./;

/** A reader's warning in the candidate's language. The readers write English, so known ones are matched by how they start. */
export function warningText(warning: string, words: typeof en.warnings = en.warnings): string {
  if (warning.startsWith(TWO_EXAMS)) return words.twoExams;
  if (warning.startsWith(COURSE_WITHOUT_SCHOOL)) return words.courseWithoutSchool;
  if (warning.startsWith(TOO_MANY_SUBJECTS)) return words.tooManySubjects;
  const twice = APPEARED_TWICE.exec(warning);
  return twice ? formatTemplate(words.appearedTwice, { subject: twice[1] }) : warning;
}

/** Where a review answer came from: read from the message, changed since, or added since. */
export type Provenance = "read" | "changed" | "added";

/** Each review row as the candidate reads it, "" when unanswered. The same picks in another order are no change. */
export function reviewValues(d: Draft) {
  const olevel = d.sittings
    .map((s) => [s.exam, ...Object.entries(s.grades).flatMap(([subject, g]) => (g ? [`${subject} ${g}`] : [])).sort()])
    .filter((s) => s.length > 1);
  return {
    course: d.programmeId ?? "",
    subjects: [...d.combination].sort().join(),
    olevel: olevel.length ? JSON.stringify(olevel) : "",
    score: d.scoreStatus === "written" ? d.score : "",
  };
}

/** Where a review answer came from: its value when the message was read against its value now. */
export const provenance = (read: string, now: string): Provenance | undefined =>
  read === now ? (now ? "read" : undefined) : read ? "changed" : "added";
