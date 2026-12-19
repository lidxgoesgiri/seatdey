import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadDataset } from "@/data/load";
import { EVAL_EVIDENCE } from "./evidence";

type Report = { asOf: string; dataVersion: string; checks: { passed: number; total: number }; parse: { correctFields: number; totalFields: number } };

const dir = join(process.cwd(), "evidence");
const read = (file: string): Report => JSON.parse(readFileSync(join(dir, file), "utf8"));
const numbers = (r: Report) => ({
  dataVersion: r.dataVersion,
  checks: { passed: r.checks.passed, total: r.checks.total },
  parse: { passed: r.parse.correctFields, total: r.parse.totalFields },
});

describe("EVAL_EVIDENCE", () => {
  it("carries the numbers of the newest eval report, picked by the date in its file name", () => {
    const newest = readdirSync(dir).filter((f) => /^eval-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().at(-1)!;
    const { dataVersion, checks, parse } = EVAL_EVIDENCE;
    expect({ dataVersion, checks, parse }).toEqual(numbers(read(newest)));
  });

  // A later run with the same results may exist; the date and link must still name a real run with these numbers.
  it("names a report of a run with exactly those numbers", () => {
    const report = read(`eval-${EVAL_EVIDENCE.asOf}.json`);
    expect(report.asOf).toBe(EVAL_EVIDENCE.asOf);
    expect(numbers(report)).toEqual({ dataVersion: EVAL_EVIDENCE.dataVersion, checks: EVAL_EVIDENCE.checks, parse: EVAL_EVIDENCE.parse });
    expect(existsSync(join(dir, `eval-${EVAL_EVIDENCE.asOf}.md`))).toBe(true);
    expect(EVAL_EVIDENCE.reportUrl).toBe(`https://github.com/lidxgoesgiri/seatdey/blob/main/evidence/eval-${EVAL_EVIDENCE.asOf}.md`);
  });

  it("was measured on the data the app ships", () => {
    expect(EVAL_EVIDENCE.dataVersion).toBe(loadDataset().dataVersion);
  });
});
