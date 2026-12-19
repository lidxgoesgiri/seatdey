import { describe, expect, it } from "vitest";
import type { Reason } from "@/contracts";
import { checkProfile } from "@/engine";
import { dataset, profile } from "@/engine/fixtures";
import { fitsNote, formatDay, nextStep, outcomeCopy, reasonCounts } from "./copy";

const reason = (status: Reason["status"], code: string): Reason => ({ area: "score", status, code, text: code });

describe("result summary", () => {
  const noScore = [reason("pass", "UTME_OK"), reason("pass", "OLEVEL_OK"), reason("info", "SCORE_TARGET")];
  const scored = [reason("pass", "UTME_OK"), reason("pass", "OLEVEL_OK"), reason("pass", "SCORE_OK")];

  it("says the UTME score is not checked yet when the candidate has no score", () => {
    expect(reasonCounts(noScore)).toBe("2 met · UTME score not checked yet");
    expect(outcomeCopy("FITS", noScore).line).toContain("isn't checked yet");
    expect(fitsNote(noScore)).toBe("Subjects and grades only — not an admission offer.");
  });

  it("claims a full fit only once the score was checked", () => {
    expect(reasonCounts(scored)).toBe("3 met");
    expect(outcomeCopy("FITS", scored).line).toBe("You meet the published minimums for this course.");
    expect(fitsNote(scored)).toBe("Meets published minimums — not an admission offer.");
  });

  it("prints dates the way reason rows do", () => {
    expect(formatDay("2026-12-16")).toBe("16 Dec 2026");
  });
});

describe("next step for a score or O'level grade", () => {
  // Reasons come from the engine itself, so a reworded engine line fails here instead of silently losing its action.
  const check = (code: string, p: Parameters<typeof profile>[0], othersFit: boolean) => {
    const reason = checkProfile(profile(p), dataset, { asOf: "2026-12-20" }).verdict.reasons.find((r) => r.code === code);
    if (!reason) throw new Error(`no ${code} reason`);
    return nextStep(reason, p.combo, undefined, othersFit);
  };
  const science: [string, string, string] = ["biology", "chemistry", "physics"];
  const grades = { english: "B3", mathematics: "B3", biology: "B3", chemistry: "B3", physics: "B3" } as const;
  const below = {
    SCORE_BELOW_POSTUTME: { combo: science, target: "testu-nursing", score: 190 },
    OLEVEL_GRADE_LOW: { combo: science, target: "testu-nursing", sittings: [{ ...grades, mathematics: "D7" as const }] },
    OLEVEL_REQUIRED_MISSING: { combo: science, target: "testu-nursing", sittings: [{ english: "B3", mathematics: "B3", biology: "B3", chemistry: "B3" } as const] },
  };

  it("names the score to aim for, and the courses below that screen at this one", () => {
    expect(check("SCORE_BELOW_POSTUTME", below.SCORE_BELOW_POSTUTME, true)).toBe(
      "Aim for 200 or more in UTME 2027, or pick one of the courses below that screens at your score.",
    );
  });

  it("names the national minimum, which no list of other courses can get round", () => {
    expect(check("SCORE_BELOW_NATIONAL", { combo: science, target: "testu-nursing", score: 140 }, false)).toBe(
      "Aim for 150 or more in UTME 2027; no university can screen you below it.",
    );
  });

  it("names the grade and subject to get at a resit", () => {
    expect(check("OLEVEL_GRADE_LOW", below.OLEVEL_GRADE_LOW, true)).toBe(
      "Get at least C6 in Mathematics at a resit (WAEC, NECO or GCE), or pick one of the courses below that your grades fit.",
    );
    expect(check("OLEVEL_REQUIRED_MISSING", below.OLEVEL_REQUIRED_MISSING, true)).toBe(
      "Add Physics at a resit (WAEC, NECO or GCE), or pick one of the courses below that your grades fit.",
    );
  });

  it("keeps only the first step when no course below fits, rather than point at an empty list", () => {
    expect(check("SCORE_BELOW_POSTUTME", below.SCORE_BELOW_POSTUTME, false)).toBe("Aim for 200 or more in UTME 2027.");
    expect(check("OLEVEL_GRADE_LOW", below.OLEVEL_GRADE_LOW, false)).toBe("Get at least C6 in Mathematics at a resit (WAEC, NECO or GCE).");
    expect(check("OLEVEL_REQUIRED_MISSING", below.OLEVEL_REQUIRED_MISSING, false)).toBe("Add Physics at a resit (WAEC, NECO or GCE).");
  });

  it("keeps the reason's own line when the engine's wording no longer matches", () => {
    const reworded: Reason = { area: "score", status: "fail", code: "SCORE_BELOW_POSTUTME", text: "TESTU needs a higher UTME score." };
    expect(nextStep(reworded, [], undefined, true)).toBe(reworded.text);
  });
});

describe("next step for a missing UTME subject", () => {
  const missing = (subject: string): Reason => ({ area: "utme", status: "fail", code: "UTME_REQUIRED_MISSING", text: "required", subjects: [subject] });
  // UNILAG Nursing Science's rule; the demo candidate wrote Biology, Chemistry and Economics.
  const nursing = { required: ["biology", "chemistry", "physics"], oneOf: [] };
  const deadline = "in your UTME subjects before registration closes on 17 Jan 2027.";

  it("suggests replacing the one subject the course doesn't need", () => {
    expect(nextStep(missing("physics"), ["biology", "chemistry", "economics"], nursing)).toBe(`Replace Economics with Physics ${deadline}`);
  });

  it("lists every subject that could make way", () => {
    expect(nextStep(missing("physics"), ["biology", "economics", "government"], nursing)).toBe(`Replace Economics or Government with Physics ${deadline}`);
    expect(nextStep(missing("physics"), ["economics", "government", "literature-in-english"], nursing)).toBe(
      `Replace Economics, Government or Literature in English with Physics ${deadline}`,
    );
  });

  it("keeps a subject that a 'pick one of' group still needs", () => {
    const computerScience = { required: ["mathematics", "physics"], oneOf: [{ pick: 1, from: ["chemistry", "biology"] }] };
    expect(nextStep(missing("physics"), ["mathematics", "chemistry", "economics"], computerScience)).toBe(`Replace Economics with Physics ${deadline}`);
    expect(nextStep(missing("physics"), ["mathematics", "chemistry", "biology"], computerScience)).toBe(`Replace Chemistry or Biology with Physics ${deadline}`);
  });

  it("says add when fewer than three UTME subjects are chosen", () => {
    expect(nextStep(missing("physics"), ["biology", "chemistry"], nursing)).toBe("Add Physics to your UTME subjects before registration closes on 17 Jan 2027.");
  });
});
