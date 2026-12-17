import { describe, expect, it } from "vitest";
import { ProfileSchema } from "@/contracts";
import { profile } from "@/engine/fixtures";
import { emptyDraft, firstOpenStep, fromProfile, toProfile, validateStep, withDefaultRows } from "./draft";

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
});
