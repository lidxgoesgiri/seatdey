// In-progress answers for /check. Kept in memory only; it becomes a Profile when the candidate presses "Check my course".
import type { Grade, Profile } from "@/contracts";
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
};
export type StepError = { field: string; message: string };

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
      return d.programmeId ? [] : [{ field: "course", message: "Choose the course you want to study." }];
    case 2:
      return d.combination.length === 3 ? [] : [{ field: "subjects", message: "Choose 3 subjects besides English." }];
    case 3: {
      const rows = d.sittings.flatMap((s, i) => Object.entries(s.grades).map(([subject, grade]) => ({ i, subject, grade })));
      if (!rows.length) return [{ field: "olevel", message: "Add at least one O'level subject." }];
      return rows
        .filter((r) => !r.grade)
        .map((r) => ({ field: `grade-${r.i}-${r.subject}`, message: `Add a grade for ${subjectName(r.subject)}, or mark it as awaiting result.` }));
    }
    case 4: {
      if (d.scoreStatus === "planned") return [];
      const n = Number(d.score);
      return d.score.trim() !== "" && Number.isInteger(n) && n >= 0 && n <= 400 ? [] : [{ field: "score", message: "Enter a score from 0 to 400." }];
    }
    default:
      return [];
  }
}

/** First visit to the O'level step: list English, Mathematics and the course's required subjects so only grades need tapping. */
export function withDefaultRows(d: Draft, requiredSubjects: string[]): Draft {
  if (d.sittings.some((s) => Object.keys(s.grades).length)) return d;
  const rows = [...new Set(["english", "mathematics", ...requiredSubjects])];
  return { ...d, sittings: [{ ...d.sittings[0], grades: Object.fromEntries(rows.map((s) => [s, undefined])) }, ...d.sittings.slice(1)] };
}

/** The first step that still has problems, or STEPS (review) when everything is answered. */
export const firstOpenStep = (d: Draft) => [1, 2, 3, 4].find((s) => validateStep(s, d).length) ?? STEPS;

/** What the form holds once a typed message is read. Every grade lands in one sitting. */
export function draftFromParse(p: ProfileDraft): Draft {
  const grades: Record<string, GradeOrAwaiting | undefined> = Object.fromEntries(p.olevel.grades.map((g) => [g.subject, g.grade]));
  for (const s of p.olevel.awaiting) grades[s] = "awaiting";
  return {
    programmeId: p.target.programmeId,
    combination: p.utme.combination.filter((s) => s !== "english").slice(0, 3),
    sittings: [{ exam: p.olevel.exam ?? "WAEC", grades }],
    scoreStatus: p.utme.score !== undefined ? "written" : p.utme.status,
    score: p.utme.score?.toString() ?? "",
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

export type Provenance = "From your message" | "Changed by you" | "Added by you";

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
  read === now ? (now ? "From your message" : undefined) : read ? "Changed by you" : "Added by you";
