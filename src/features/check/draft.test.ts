import { describe, expect, it } from "vitest";
import { ProfileSchema } from "@/contracts";
import { loadDataset } from "@/data/load";
import { profile } from "@/engine/fixtures";
import { check as pcm } from "@/i18n/pcm/check";
import { parseProfile } from "@/server/parse";
import {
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
