// /api/parse pipeline (PRD §10.2): size check → PII strip → AI adapters in order → rules-based parser.
import { SUBJECTS, UTME_SUBJECT_IDS, type InstitutionFile, type Subject } from "@/contracts";
import { AppError } from "../platform/errors";
import { emptyDraft, type ProfileDraft } from "./draft";
import { redactPii } from "./pii";
import type { Adapter, ModelReading } from "./reading";
import { mentionsTwoExams, parseWithRules, resolveTarget, TWO_EXAMS } from "./rules";

export const MAX_TEXT = 1000;

export type ParseResult = {
  profile: ProfileDraft;
  unresolved: string[];
  provider: Adapter["name"] | "rules";
  warnings: string[];
};

const usable = (d: ProfileDraft) =>
  d.olevel.grades.length > 0 || d.olevel.awaiting.length > 0 || d.utme.combination.length > 0 || d.utme.score !== undefined || !!d.target.institutionId;

function keepWords(institutions: InstitutionFile[]): Set<string> {
  const words = [
    ...SUBJECTS.flatMap((s) => [s.name, ...s.aliases]),
    ...institutions.flatMap((i) => [i.name, i.shortName, ...i.aliases, ...i.programmes.flatMap((p) => [p.name, ...p.aliases])]),
  ];
  return new Set(words.flatMap((w) => [w.toLowerCase(), w.toLowerCase().split(/\s+/)[0]]));
}

/** Turns a model reading into a draft with the same rules the rules-based parser follows. */
export function fromReading(reading: ModelReading, institutions: InstitutionFile[], warnings: string[]): ProfileDraft {
  const draft = emptyDraft();
  const seen = new Set<Subject>();
  for (const g of reading.olevelGrades) {
    if (seen.has(g.subject)) continue;
    seen.add(g.subject);
    draft.olevel.grades.push(g);
  }
  draft.olevel.awaiting = [...new Set(reading.awaitingSubjects)].filter((s) => !seen.has(s));
  const combo = [...new Set(reading.utmeSubjects)].filter((s) => s !== "english" && UTME_SUBJECT_IDS.has(s));
  if (combo.length > 3) warnings.push("More than three UTME subjects besides English were mentioned. We kept the first three.");
  draft.utme.combination = combo.slice(0, 3);
  if (reading.utmeScore !== null) {
    draft.utme.score = reading.utmeScore;
    draft.utme.status = "written";
  }
  if (reading.exam) draft.olevel.exam = reading.exam;
  draft.target = resolveTarget(`${reading.institutionName ?? ""} ${reading.courseName ?? ""}`.toLowerCase(), institutions, warnings);
  return draft;
}

export async function parseProfile(text: string, deps: { adapters: Adapter[]; institutions: InstitutionFile[] }): Promise<ParseResult> {
  const trimmed = text.trim();
  if (!trimmed) throw new AppError("BAD_INPUT", "Type your grades, UTME subjects or the course you want.");
  if (trimmed.length > MAX_TEXT) throw new AppError("TOO_LARGE");

  const { text: redacted } = redactPii(trimmed, keepWords(deps.institutions));

  for (const adapter of deps.adapters) {
    // A model returns one set of grades, so the sittings warning comes from the text whoever reads it.
    const warnings: string[] = mentionsTwoExams(redacted.toLowerCase()) ? [TWO_EXAMS] : [];
    try {
      const reading = await adapter.read(redacted, AbortSignal.timeout(adapter.timeoutMs));
      const draft = fromReading(reading, deps.institutions, warnings);
      if (usable(draft)) return { profile: draft, unresolved: [], provider: adapter.name, warnings };
    } catch (error) {
      console.warn(JSON.stringify({ route: "parse", adapter: adapter.name, failed: String((error as Error)?.name ?? error).slice(0, 80) }));
    }
  }

  const rules = parseWithRules(redacted, deps.institutions);
  if (!usable(rules.draft)) throw new AppError("PARSE_UNUSABLE");
  return { profile: rules.draft, unresolved: rules.unresolved, provider: "rules", warnings: rules.warnings };
}
