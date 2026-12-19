import { describe, expect, it } from "vitest";
import { ProfileSchema } from "@/contracts";
import { loadDataset } from "@/data/load";
import { profile } from "@/engine/fixtures";
import { parseProfile } from "@/server/parse";
import {
  draftFromParse,
  emptyDraft,
  entryStepAfterParse,
  firstOpenStep,
  foundNoCourse,
  fromProfile,
  provenance,
  reviewValues,
  STEPS,
  toProfile,
  validateStep,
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
    expect(validateStep(3, d)).toEqual([{ field: "grade-0-physics", message: "Add a grade for Physics, or mark it as awaiting result." }]);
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
    expect(tags(read)).toEqual({ course: "From your message", subjects: "From your message", olevel: "From your message", score: undefined });
    // The same subjects in another order, and an empty second sitting, change nothing the row shows.
    expect(tags({ ...read, combination: ["physics", "biology", "chemistry"], sittings: [...read.sittings, { exam: "NECO", grades: {} }] })).toMatchObject({
      subjects: "From your message",
      olevel: "From your message",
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
    expect(tags(split)).toEqual({ course: "Changed by you", subjects: "From your message", olevel: "Changed by you", score: "Added by you" });
    expect(provenance(reviewValues(split).score, reviewValues(read).score)).toBe("Changed by you");
    expect(provenance(reviewValues(emptyDraft()).course, "testu-nursing")).toBe("Added by you");
  });
});
