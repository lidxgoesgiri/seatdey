// The latest `npm run eval` result, for pages that cite it; evidence.test.ts keeps its numbers equal to the newest evidence/eval-*.json.
export const EVAL_EVIDENCE: {
  asOf: string;
  dataVersion: string;
  checks: { passed: number; total: number };
  parse: { passed: number; total: number };
  reportUrl: string;
} = {
  asOf: "2026-12-20",
  dataVersion: "983e67da",
  checks: { passed: 69, total: 69 },
  parse: { passed: 55, total: 55 },
  reportUrl: "https://github.com/lidxgoesgiri/seatdey/blob/main/evidence/eval-2026-12-20.md",
};
