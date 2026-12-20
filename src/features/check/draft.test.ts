import { describe, expect, it } from "vitest";
import { ProfileSchema, type Requirement } from "@/contracts";
import { loadDataset } from "@/data/load";
import { profile } from "@/engine/fixtures";
import { check as pcm } from "@/i18n/pcm/check";
import { parseProfile } from "@/server/parse";
import {
  creditProgress,
  draftFromParse,
  emptyDraft,
  entryStepAfterParse,
  errorText,
  firstOpenStep,
  foundNoCourse,
  fromProfile,
  provenance,
  reviewValues,
  STEPS,
  toProfile,
  validateStep,
  warningText,
  withDefaultRows,
  type Draft,
} from "./draft";

describe("check draft", () => {
  it("turns a profile into a draft and back without losing answers, including awaited results", () => {
    const p = profile({
      combo: ["biology", "chemistry", "physics"],
      target: "testu-nursing",
      sittings: [{ english: "B3", mathematics: "C4" }],
      awaiting: ["biology"],
      score: 230,
    });
    const back = toProfile(fromProfile(p));
    expect(back).toEqual(p);
    expect(ProfileSchema.safeParse(back).success).toBe(true);
  });

  it("asks for a grade on every O'level row, accepting 'awaiting'", () => {
    const d = emptyDraft();
    d.sittings[0].grades = { english: "B3", physics: undefined, biology: "awaiting" };
    expect(validateStep(3, d)).toEqual([{ field: "grade-0-physics" }]);
    expect(errorText("grade-0-physics")).toBe("Add a grade for Physics, or mark it as awaiting result.");
    // A subject id with dashes stays whole.
    expect(errorText("grade-1-literature-in-english", pcm.errors)).toBe("Add grade for Literature in English, or mark am as “Result never come out”.");
    expect(errorText("score")).toBe("Enter a score from 0 to 400.");
  });

  it("words the readers' known warnings in the candidate's language and shows any other as sent", async () => {
    const read = async (text: string) => (await parseProfile(text, { adapters: [], institutions: loadDataset().institutions })).warnings;
    const warnings = [
      ...(await read("WAEC: English B3, Maths C4. NECO: Chemistry C5. JAMB subjects na biology, chemistry, physics. I wan read Medicine for OAU.")),
      ...(await read("I wan read Medicine for ABU. I get B3 maths, C4 english.")),
      ...(await read("JAMB subjects na physics, chemistry, biology and government. I get B3 maths.")),
      ...(await read("I get B3 maths, C4 maths, B2 english.")),
    ];
    expect(warnings).toHaveLength(4);
    for (const w of warnings) {
      // English shows exactly what the reader sent; Pidgin has its own words for each.
      expect(warningText(w)).toBe(w);
      expect(warningText(w, pcm.warnings)).not.toBe(w);
    }
    expect(warningText("Mathematics appeared twice. We kept the first grade.", pcm.warnings)).toBe("Mathematics show two times. We keep the first grade.");
    expect(warningText("A warning nobody wrote words for.", pcm.warnings)).toBe("A warning nobody wrote words for.");
  });

  it("only accepts whole UTME scores from 0 to 400 once the candidate says they wrote it", () => {
    const d = { ...emptyDraft(), scoreStatus: "written" as const };
    for (const bad of ["", "401", "12.5", "abc"]) expect(validateStep(4, { ...d, score: bad })).toHaveLength(1);
    expect(validateStep(4, { ...d, score: "230" })).toEqual([]);
    expect(validateStep(4, { ...d, scoreStatus: "planned", score: "" })).toEqual([]);
  });

  it("lists English, Mathematics and the course's required subjects on first visit, and never overwrites answers", () => {
    const d = withDefaultRows(emptyDraft(), ["english", "biology", "physics"]);
    expect(Object.keys(d.sittings[0].grades)).toEqual(["english", "mathematics", "biology", "physics"]);
    const answered = { ...emptyDraft(), sittings: [{ exam: "WAEC" as const, grades: { english: "B3" as const } }] };
    expect(withDefaultRows(answered, ["biology"])).toBe(answered);
  });

  it("knows the first step that still needs an answer", () => {
    const d = emptyDraft();
    expect(firstOpenStep(d)).toBe(1);
    const complete = fromProfile(profile({ combo: ["biology", "chemistry", "physics"], target: "testu-nursing" }));
    expect(firstOpenStep(complete)).toBe(5);
  });

  it("opens a message that names two exams on the O'level step, where its grades can be split into sittings", async () => {
    // Read into one sitting, this message went straight to the review and gave Fits; OAU Medicine needs one sitting.
    const text =
      "WAEC: English B3, Maths C4, Biology B2. NECO: Chemistry C5, Physics C6. JAMB subjects na biology, chemistry, physics. I wan read Medicine for OAU.";
    const read = await parseProfile(text, { adapters: [], institutions: loadDataset().institutions });
    const d = draftFromParse(read.profile);
    expect(d.sittings).toHaveLength(1);
    expect(firstOpenStep(d)).toBe(STEPS);
    expect(entryStepAfterParse(read.warnings, d)).toBe(3);
    // Any other message opens where it did before.
    expect(entryStepAfterParse([], d)).toBe(STEPS);
    expect(entryStepAfterParse(["Physics appeared twice. We kept the first grade."], d)).toBe(STEPS);
    expect(entryStepAfterParse(read.warnings, emptyDraft())).toBe(1);
  });

  it("holds a two-exam message on the O'level step until its grades are split or said to be one sitting", async () => {
    const text =
      "WAEC: English B2, Mathematics A1, Physics B3. NECO: Chemistry B2, Biology A1. UTME subjects: Physics, Chemistry, Biology. I scored 290 in UTME. I want to study Medicine at OAU.";
    const read = await parseProfile(text, { adapters: [], institutions: loadDataset().institutions });
    const merged = draftFromParse(read.profile, read.warnings);
    expect(merged.examsToSplit).toBe(true);
    // Held: no review, no result, whatever step the URL asks for.
    expect(validateStep(3, merged).map((e) => e.field)).toContain("sittings");
    expect(firstOpenStep(merged)).toBe(3);
    // Survives a reload: the draft is stored as JSON.
    expect(firstOpenStep(JSON.parse(JSON.stringify(merged)) as Draft)).toBe(3);

    // An empty second sitting splits nothing.
    const empty: Draft = { ...merged, sittings: [...merged.sittings, { exam: "NECO", grades: {} }] };
    expect(validateStep(3, empty).map((e) => e.field)).toContain("sittings");

    // Split: chemistry and biology move to a NECO sitting, and the one-sitting rule now decides.
    const { chemistry, biology, ...waec } = merged.sittings[0].grades;
    const split: Draft = { ...merged, sittings: [{ exam: "WAEC", grades: waec }, { exam: "NECO", grades: { chemistry, biology } }] };
    expect(validateStep(3, split)).toEqual([]);
    expect(firstOpenStep(split)).toBe(STEPS);
    expect(toProfile(split).olevel.sittings).toHaveLength(2);

    // Or the candidate says they are one sitting (an exam named twice, or a slip).
    expect(validateStep(3, { ...merged, examsToSplit: false })).toEqual([]);
    expect(errorText("sittings")).toMatch(/second sitting/);
    expect(errorText("sittings", pcm.errors)).toMatch(/second sitting/);

    // Two WAEC years are two sittings too; a message with one exam is not held.
    const years = await parseProfile("WAEC 2024: English C4, Maths B3. WAEC 2025: Biology B2, Chemistry C5, Physics C6. JAMB: physics, chemistry, biology. Medicine for OAU.", {
      adapters: [],
      institutions: loadDataset().institutions,
    });
    expect(draftFromParse(years.profile, years.warnings).examsToSplit).toBe(true);
    const one = await parseProfile("WAEC: English C4, Maths B3, Biology B2, Chemistry C5, Physics C6. JAMB: physics, chemistry, biology. Medicine for OAU.", {
      adapters: [],
      institutions: loadDataset().institutions,
    });
    expect(draftFromParse(one.profile, one.warnings).examsToSplit).toBe(false);
  });

  it("tells a message that names no course we cover from one that names a course but not its school", async () => {
    const noCourse = async (text: string) => {
      const read = await parseProfile(text, { adapters: [], institutions: loadDataset().institutions });
      return foundNoCourse(read.warnings, draftFromParse(read.profile));
    };
    expect(await noCourse("I want to study Mass Communication at UNILAG. WAEC: English B3, Maths C4.")).toBe(true);
    // Medicine is covered, just not at ABU: the reader's own warning says the school is missing.
    expect(await noCourse("I wan read Medicine for ABU. I get B3 maths, C4 english.")).toBe(false);
    expect(await noCourse("I wan read Law for UNILAG. I get B3 maths, C4 english.")).toBe(false);
  });

  it("tags each review row by where its answer came from", () => {
    const read: Draft = {
      programmeId: "testu-nursing",
      combination: ["biology", "chemistry", "physics"],
      sittings: [{ exam: "WAEC", grades: { english: "B3", mathematics: "C4" } }],
      scoreStatus: "planned",
      score: "",
    };
    const tags = (now: Draft) => {
      const [before, after] = [reviewValues(read), reviewValues(now)];
      return Object.fromEntries((Object.keys(before) as (keyof typeof before)[]).map((k) => [k, provenance(before[k], after[k])]));
    };
    // Nothing was read for the score, and nothing was added.
    expect(tags(read)).toEqual({ course: "read", subjects: "read", olevel: "read", score: undefined });
    // The same subjects in another order, and an empty second sitting, change nothing the row shows.
    expect(tags({ ...read, combination: ["physics", "biology", "chemistry"], sittings: [...read.sittings, { exam: "NECO", grades: {} }] })).toMatchObject({
      subjects: "read",
      olevel: "read",
    });
    const split: Draft = {
      ...read,
      programmeId: "testu-medicine",
      sittings: [
        { exam: "WAEC", grades: { english: "B3" } },
        { exam: "NECO", grades: { mathematics: "C4" } },
      ],
      scoreStatus: "written",
      score: "230",
    };
    expect(tags(split)).toEqual({ course: "changed", subjects: "read", olevel: "changed", score: "added" });
    expect(provenance(reviewValues(split).score, reviewValues(read).score)).toBe("changed");
    expect(provenance(reviewValues(emptyDraft()).course, "testu-nursing")).toBe("added");
  });
});

describe("step 3 credit count", () => {
  const olevel = (sittingOptions: Requirement["olevel"]["sittingOptions"]) => ({ sittingOptions, required: [], oneOf: [] }) as unknown as Requirement["olevel"];
  const oneSitting = olevel([{ maxSittings: 1, minCredits: 5 }]);
  const twoAllowed = olevel([{ maxSittings: 1, minCredits: 5 }, { maxSittings: 2, minCredits: 6 }]);
  const draft = (...sittings: Record<string, string>[]): Draft => ({
    ...emptyDraft(),
    sittings: sittings.map((grades) => ({ exam: "WAEC", grades: grades as Draft["sittings"][number]["grades"] })),
  });
  const one = draft({ english: "B3", mathematics: "C4", physics: "C5", chemistry: "C6", biology: "D7", economics: "awaiting" });
  const two = draft({ english: "B3", mathematics: "C4", physics: "C5" }, { chemistry: "B2", biology: "C6" });

  it("counts one sitting's credits against the fewest the course takes", () => {
    expect(creditProgress(one, oneSitting)).toEqual({ credits: 4, need: 5 });
    expect(creditProgress(one, twoAllowed)).toEqual({ credits: 4, need: 5 });
  });

  it("adds two sittings only where the course takes two, against its two-sitting minimum", () => {
    expect(creditProgress(two, twoAllowed)).toEqual({ credits: 5, need: 6 });
    // A one-sitting course: the best single sitting is what counts.
    expect(creditProgress(two, oneSitting)).toEqual({ credits: 3, need: 5 });
  });

  it("leaves out a credit the school doesn't count", () => {
    expect(creditProgress(draft({ english: "B3", marketing: "C5" }), oneSitting, (s) => s !== "marketing")).toEqual({ credits: 1, need: 5 });
  });
});
