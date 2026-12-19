import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ProfileSchema, type Outcome } from "@/contracts";
import { loadDataset } from "@/data/load";
import { checkProfile } from "@/engine";
import { parseProfile } from "@/server/parse";
import { draftFromParse, firstOpenStep, STEPS, toProfile } from "./draft";
import { EXAMPLE_MESSAGES } from "./examples";

type Expected = {
  programmeId: string;
  combination: string[];
  score?: number;
  awaiting?: string[];
  outcome: Outcome;
  codes: string[];
  firstAlternative?: { programmeId: string; outcome: Outcome };
};

// What each message must be read as, and what the engine then decides.
const EXPECTED: Record<string, Expected> = {
  "law-unilag-maths-d7": {
    programmeId: "unilag-law",
    combination: ["literature-in-english", "government", "crs"],
    score: 255,
    outcome: "DOES_NOT_FIT",
    codes: ["UTME_OK", "OLEVEL_GRADE_LOW", "SCORE_OK"],
    firstAlternative: { programmeId: "ui-law", outcome: "FITS" },
  },
  "nursing-lasu-physics-pending": {
    programmeId: "lasu-nursing-science",
    combination: ["biology", "chemistry", "physics"],
    awaiting: ["physics"],
    outcome: "AT_RISK",
    codes: ["UTME_OK", "OLEVEL_AWAITING", "SCORE_TARGET"],
  },
  "pharmacy-ui-score-187": {
    programmeId: "ui-pharmacy",
    combination: ["physics", "chemistry", "biology"],
    score: 187,
    outcome: "DOES_NOT_FIT",
    codes: ["UTME_OK", "OLEVEL_OK", "SCORE_BELOW_POSTUTME"],
    firstAlternative: { programmeId: "uniport-pharmacy", outcome: "FITS" },
  },
  "medicine-oau-score-290": {
    programmeId: "oau-medicine-and-surgery",
    combination: ["physics", "chemistry", "biology"],
    score: 290,
    outcome: "FITS",
    codes: ["UTME_OK", "OLEVEL_OK", "SCORE_OK"],
  },
};

const data = loadDataset();

describe("example messages", () => {
  it("are three or four short chips, at least two in Pidgin, leading with a problem and holding at most one Fits", () => {
    expect(EXAMPLE_MESSAGES.length).toBeGreaterThanOrEqual(3);
    expect(EXAMPLE_MESSAGES.length).toBeLessThanOrEqual(4);
    expect(new Set(EXAMPLE_MESSAGES.map((m) => m.id)).size).toBe(EXAMPLE_MESSAGES.length);
    expect(EXAMPLE_MESSAGES.filter((m) => m.lang === "pcm").length).toBeGreaterThanOrEqual(2);
    for (const m of EXAMPLE_MESSAGES) {
      expect(m.label.length).toBeLessThanOrEqual(34);
      // These names belong to buttons the end-to-end suite looks for.
      expect(m.label).not.toMatch(/try the example|continue|check my course/i);
    }
    expect(Object.keys(EXPECTED).sort()).toEqual(EXAMPLE_MESSAGES.map((m) => m.id).sort());
    const outcomes = EXAMPLE_MESSAGES.map((m) => EXPECTED[m.id].outcome);
    expect(outcomes[0]).not.toBe("FITS");
    expect(outcomes.filter((o) => o === "FITS").length).toBeLessThanOrEqual(1);
  });

  it("each appear word for word in the parse eval samples", () => {
    const samples: { text: string }[] = JSON.parse(readFileSync(join(process.cwd(), "evals/parse/samples.json"), "utf8"));
    for (const m of EXAMPLE_MESSAGES) expect(samples.map((s) => s.text)).toContain(m.text);
  });

  it.each(EXAMPLE_MESSAGES.map((m) => [m.id, m] as const))("%s is read in full, opens on the confirm step and gives its pinned result", async (_, m) => {
    const want = EXPECTED[m.id];
    // No AI key: the live path today, with personal data stripped first.
    const read = await parseProfile(m.text, { adapters: [], institutions: data.institutions });
    expect(read).toMatchObject({ provider: "rules", unresolved: [], warnings: [] });
    expect(read.profile.target.programmeId).toBe(want.programmeId);
    expect(read.profile.utme.combination).toEqual(want.combination);
    expect(read.profile.utme.score).toBe(want.score);
    expect(read.profile.olevel.awaiting).toEqual(want.awaiting ?? []);

    const draft = draftFromParse(read.profile);
    expect(firstOpenStep(draft)).toBe(STEPS);
    const profile = ProfileSchema.parse(toProfile(draft));

    const { verdict, alternatives } = checkProfile(profile, data, { asOf: "2026-12-19" });
    expect(verdict.outcome).toBe(want.outcome);
    expect(verdict.reasons.map((r) => r.code)).toEqual(expect.arrayContaining(want.codes));
    if (want.firstAlternative) expect(alternatives[0]).toMatchObject(want.firstAlternative);
  });
});
