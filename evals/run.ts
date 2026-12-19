// Golden evals (PRD §12): runs the real engine on the real dataset and the rules-based parser on sample messages,
// then writes evidence/eval-<asOf>.{json,md}. Exits non-zero on any miss so `npm run verify` fails loudly.
// Usage: npx tsx evals/run.ts [--as-of YYYY-MM-DD]
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Outcome, Profile } from "@/contracts";
import { loadDataset } from "@/data/load";
import { checkProfile } from "@/engine";
import { parseWithRules } from "@/server/parse/rules";
import type { ProfileDraft } from "@/server/parse/draft";

type CheckCase = {
  id: string;
  why: string;
  profile: Profile;
  expected: { outcome: Outcome; includeCodes?: string[]; excludeCodes?: string[] };
};
// `null` pins that nothing was read: no score in a phone number, no course when several schools offer it.
type ParseCase = {
  id: string;
  text: string;
  expected: Partial<{ grades: ProfileDraft["olevel"]["grades"]; awaiting: string[]; combination: string[]; score: number | null; programmeId: string | null }>;
};

const root = process.cwd();
// Local calendar date: a UTC date can name yesterday and overwrite that day's evidence.
const asOf = process.argv.includes("--as-of") ? process.argv[process.argv.indexOf("--as-of") + 1] : new Date().toLocaleDateString("sv-SE");
const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
const jsonFiles = (dir: string) => readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => join(dir, f));

// The app's own loader: same zod checks and same dataVersion as /api/health, so the evidence names the data that ships.
const dataset = loadDataset();

// Every one-tap demo must produce the outcome its label promises.
const demoCases: CheckCase[] = dataset.demos.map(
  (d) => ({ id: `demo:${d.id}`, why: `Demo chip "${d.label}"`, profile: d.profile, expected: { outcome: d.expectedOutcome } }),
);

const checkResults = [...jsonFiles(join(root, "evals/checks")).flatMap((file) => readJson<CheckCase[]>(file)), ...demoCases].map((c) => {
  const { verdict } = checkProfile(c.profile, dataset, { asOf });
  const codes = verdict.reasons.map((r) => r.code);
  const problems = [
    verdict.outcome !== c.expected.outcome && `outcome ${verdict.outcome}, expected ${c.expected.outcome}`,
    ...(c.expected.includeCodes ?? []).filter((code) => !codes.includes(code)).map((code) => `missing reason ${code}`),
    ...(c.expected.excludeCodes ?? []).filter((code) => codes.includes(code)).map((code) => `unexpected reason ${code}`),
  ].filter(Boolean) as string[];
  return { id: c.id, why: c.why, outcome: verdict.outcome, pass: problems.length === 0, problems };
});

const institutions = dataset.institutions;
const parseResults = jsonFiles(join(root, "evals/parse")).flatMap((file) => readJson<ParseCase[]>(file)).map((c) => {
  const { draft } = parseWithRules(c.text, institutions);
  const fields: [string, unknown, unknown][] = [];
  if (c.expected.grades) fields.push(["grades", draft.olevel.grades, c.expected.grades]);
  if (c.expected.awaiting) fields.push(["awaiting", draft.olevel.awaiting, c.expected.awaiting]);
  if (c.expected.combination) fields.push(["combination", draft.utme.combination, c.expected.combination]);
  if (c.expected.score !== undefined) fields.push(["score", draft.utme.score ?? null, c.expected.score]);
  if (c.expected.programmeId !== undefined) fields.push(["programmeId", draft.target.programmeId ?? null, c.expected.programmeId]);
  const misses = fields.filter(([, got, want]) => JSON.stringify(got) !== JSON.stringify(want)).map(([name]) => name);
  return { id: c.id, fields: fields.length, correct: fields.length - misses.length, misses };
});

const checksPassed = checkResults.filter((r) => r.pass).length;
const parseFields = parseResults.reduce((n, r) => n + r.fields, 0);
const parseCorrect = parseResults.reduce((n, r) => n + r.correct, 0);
const report = {
  asOf,
  dataVersion: dataset.dataVersion,
  checks: { passed: checksPassed, total: checkResults.length, results: checkResults },
  parse: { parser: "rules", correctFields: parseCorrect, totalFields: parseFields, results: parseResults },
};

mkdirSync(join(root, "evidence"), { recursive: true });
writeFileSync(join(root, `evidence/eval-${asOf}.json`), JSON.stringify(report, null, 2) + "\n");
const md = [
  `# SeatDey evals, ${asOf}`,
  "",
  `Data version \`${dataset.dataVersion}\`. Engine checks: **${checksPassed} of ${checkResults.length}** passed. Rules-based parser: **${parseCorrect} of ${parseFields}** fields correct.`,
  "",
  "| Check | Outcome | Result | Why this case exists |",
  "|---|---|---|---|",
  ...checkResults.map((r) => `| ${r.id} | ${r.outcome} | ${r.pass ? "pass" : `**fail:** ${r.problems.join("; ")}`} | ${r.why} |`),
  "",
  "| Parse case | Correct fields | Misses |",
  "|---|---|---|",
  ...parseResults.map((r) => `| ${r.id} | ${r.correct}/${r.fields} | ${r.misses.join(", ") || "-"} |`),
  "",
].join("\n");
writeFileSync(join(root, `evidence/eval-${asOf}.md`), md);

console.log(`checks ${checksPassed}/${checkResults.length} · parse fields ${parseCorrect}/${parseFields} · data ${dataset.dataVersion}`);
if (checksPassed !== checkResults.length || parseCorrect !== parseFields) process.exit(1);
