// Deterministic parser for free text in English or Nigerian Pidgin. Runs when every AI provider fails, and in tests.
// shortcut: keyword and alias matching, so unusual phrasing lands in `unresolved`; the AI path handles the messy cases.
import { GRADES, SUBJECTS, UTME_SUBJECT_IDS, type Grade, type InstitutionFile, type Subject } from "@/contracts";
import { emptyDraft, type ProfileDraft } from "./draft";

export type RulesParse = { draft: ProfileDraft; unresolved: string[]; warnings: string[] };

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
const VALID_GRADES = new Set<string>(GRADES);

const SUBJECT_ALIASES = SUBJECTS.flatMap((s) => s.aliases.map((alias) => ({ alias: alias.toLowerCase(), id: s.id as Subject })))
  .sort((a, b) => b.alias.length - a.alias.length);
const ALIAS_TO_ID = new Map(SUBJECT_ALIASES.map((x) => [x.alias, x.id]));
const SUBJECT_RE = new RegExp(`(?<![a-z])(${SUBJECT_ALIASES.map((x) => escape(x.alias)).join("|")})(?![a-z])`, "g");
const GRADE_RE = /(?<![a-z0-9])([a-f])\s?([1-9])(?![a-z0-9])/g;
const SCORE_RE = /(?<![\d/])(\d{2,3})(?!\s*%|\d)/g;

type Hit<T> = { value: T; at: number };

function subjectHits(lower: string): Hit<Subject>[] {
  return [...lower.matchAll(SUBJECT_RE)].map((m) => ({ value: ALIAS_TO_ID.get(m[1])!, at: m.index! }));
}

function gradeHits(lower: string): Hit<Grade>[] {
  return [...lower.matchAll(GRADE_RE)]
    .map((m) => ({ value: `${m[1].toUpperCase()}${m[2]}`, at: m.index! }))
    .filter((h): h is Hit<Grade> => VALID_GRADES.has(h.value));
}

function scoreIn(lower: string): number | undefined {
  if (!/\b(jamb|utme|score|scored|got|get|na)\b/.test(lower)) return undefined;
  for (const m of lower.matchAll(SCORE_RE)) {
    const n = Number(m[1]);
    const before = lower.slice(Math.max(0, m.index! - 8), m.index!);
    if (n > 400 || n < 0) continue;
    if (n === 400 && /(over|out of|\/)\s*$/.test(before)) continue;
    if (/\b(utme|jamb)\s*$/.test(before) && n >= 20 && n <= 30) continue; // "UTME 27" style years
    return n;
  }
  return undefined;
}

const sentences = (text: string) => text.split(/[\n;!?]+|\.(?=\s|$)/).map((s) => s.trim()).filter(Boolean);
const segments = (sentence: string) => sentence.split(",").map((s) => s.trim()).filter(Boolean);

function matchCatalog(lower: string, institutions: InstitutionFile[]) {
  const named = (names: string[]) =>
    names.map((n) => n.toLowerCase()).filter((n) => n.length > 1 && new RegExp(`(?<![a-z])${escape(n)}(?![a-z])`).test(lower));
  const institution = institutions
    .map((i) => ({ i, hits: named([i.name, i.shortName, ...i.aliases]) }))
    .filter((x) => x.hits.length)
    .sort((a, b) => Math.max(...b.hits.map((h) => h.length)) - Math.max(...a.hits.map((h) => h.length)))[0]?.i;
  const pool = institution ? institution.programmes.map((p) => ({ p, inst: institution })) : institutions.flatMap((i) => i.programmes.map((p) => ({ p, inst: i })));
  const programmes = pool
    .map((x) => ({ ...x, len: Math.max(0, ...named([x.p.name, ...x.p.aliases]).map((h) => h.length)) }))
    .filter((x) => x.len > 0)
    .sort((a, b) => b.len - a.len);
  return { institution, programmes };
}

export function parseWithRules(text: string, institutions: InstitutionFile[]): RulesParse {
  const draft = emptyDraft();
  const unresolved: string[] = [];
  const warnings: string[] = [];
  const lowerAll = text.toLowerCase();

  const exams = [...new Set([...lowerAll.matchAll(/\b(waec|wassce|gce|neco|nabteb)\b/g)].map((m) => (m[1] === "neco" ? "NECO" : m[1] === "nabteb" ? "NABTEB" : "WAEC")))];
  if (exams.length) draft.olevel.exam = exams[0] as ProfileDraft["olevel"]["exam"];
  if (exams.length > 1) warnings.push("More than one exam was mentioned. Check which results belong to which sitting in the form.");

  const seenGrades = new Set<Subject>();
  const courseBits: string[] = []; // segments without grades: where a course is named when no sentence says "want"/"read"
  let afterUtme = false; // "I scored 214 in UTME. My subjects were ..." names the combination in the next sentence
  for (const sentence of sentences(text)) {
    const lower = sentence.toLowerCase();
    const mentionsUtme = /\b(jamb|utme)\b/.test(lower);
    const carriesOver = afterUtme && /subject/.test(lower) && !/\b(waec|wassce|gce|neco|nabteb|o'? ?level)\b/.test(lower);
    afterUtme = mentionsUtme;
    const isUtme = (mentionsUtme || carriesOver) && (subjectHits(lower).length >= 2 || /subject/.test(lower));
    const isAwaiting = /(awaiting|pending|never come out|not out yet|yet to (get|collect|come))/.test(lower);

    const score = scoreIn(lower);
    if (score !== undefined && draft.utme.score === undefined && gradeHits(lower).length === 0) draft.utme.score = score;

    if (isUtme && gradeHits(lower).length === 0) {
      for (const { value } of subjectHits(lower)) {
        if (value === "english" || draft.utme.combination.includes(value)) continue;
        if (!UTME_SUBJECT_IDS.has(value)) {
          unresolved.push(`${SUBJECTS.find((s) => s.id === value)?.name} is not a UTME subject`);
          continue;
        }
        if (draft.utme.combination.length === 3) {
          warnings.push("More than three UTME subjects besides English were mentioned. We kept the first three.");
          break;
        }
        draft.utme.combination.push(value);
      }
      continue;
    }

    if (isAwaiting) {
      for (const { value } of subjectHits(lower)) if (!draft.olevel.awaiting.includes(value)) draft.olevel.awaiting.push(value);
      continue;
    }

    for (const segment of segments(sentence)) {
      const seg = segment.toLowerCase();
      const subjects = subjectHits(seg);
      const grades = gradeHits(seg);
      if (!grades.length) {
        courseBits.push(seg); // course names and chatter carry no grades
        continue;
      }
      if (subjects.length !== grades.length) {
        unresolved.push(segment.slice(0, 80));
        continue;
      }
      subjects.forEach((s, k) => {
        if (seenGrades.has(s.value)) {
          warnings.push(`${SUBJECTS.find((x) => x.id === s.value)?.name} appeared twice. We kept the first grade.`);
          return;
        }
        seenGrades.add(s.value);
        draft.olevel.grades.push({ subject: s.value, grade: grades[k].value });
      });
    }
  }

  if (draft.utme.score !== undefined) draft.utme.status = "written";
  // Course names often double as subject names ("Economics", "Maths"), so look for the course where the candidate says
  // what they want, else in the parts that carry no grades ("Maths B3, English C4. Law for UNILAG" means Law).
  const intent = sentences(text).filter((s) => INTENT_RE.test(s.toLowerCase())).join(" ").toLowerCase();
  draft.target = resolveTarget(intent || courseBits.join(" ") || lowerAll, institutions, warnings);
  return { draft, unresolved, warnings };
}

const INTENT_RE = /\b(read|study|studying|want|wan|course|apply|admission|fit|go)\b/;

/** Finds the institution and course named in lowercase text. A course offered by several schools needs the school too. */
export function resolveTarget(lower: string, institutions: InstitutionFile[], warnings: string[]): ProfileDraft["target"] {
  const target: ProfileDraft["target"] = {};
  const { institution, programmes } = matchCatalog(lower, institutions);
  if (institution) target.institutionId = institution.id;
  if (programmes.length) {
    const best = programmes.filter((p) => p.len === programmes[0].len);
    if (institution || best.length === 1) {
      target.programmeId = best[0].p.id;
      target.institutionId = best[0].inst.id;
    } else {
      warnings.push("We found the course but not the school. Pick the institution in the form.");
    }
  }
  return target;
}
