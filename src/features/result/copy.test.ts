import { describe, expect, it } from "vitest";
import type { Profile, Reason } from "@/contracts";
import { loadDataset } from "@/data/load";
import { checkProfile } from "@/engine";
import { dataset, profile } from "@/engine/fixtures";
import { DICTIONARIES } from "@/i18n";
import { engineText, fitsNote, formatDay, nextStep, nextStepParts, outcomeCopy, reasonCounts, splitTemplate } from "./copy";

const reason = (status: Reason["status"], code: string): Reason => ({ area: "score", status, code, text: code });
const pcm = DICTIONARIES.pcm;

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

  it("counts problems in the verdict line, one or many", () => {
    expect(outcomeCopy("AT_RISK", [reason("risk", "A")])).toEqual({ label: "At risk", line: "You meet most minimums, but 1 thing needs attention." });
    expect(outcomeCopy("DOES_NOT_FIT", [reason("fail", "A"), reason("fail", "B")])).toEqual({
      label: "Does not fit",
      line: "2 requirements not met. Here's what you can still change.",
    });
    expect(reasonCounts([reason("fail", "A"), reason("risk", "B"), reason("unknown", "C"), reason("pass", "D")])).toBe("1 not met · 2 to check · 1 met");
  });

  it("says the same in Pidgin, with the shared verdict words", () => {
    expect(outcomeCopy("FITS", scored, pcm)).toEqual({ label: "E fit", line: "You reach the minimum wey dem publish for this course." });
    expect(outcomeCopy("AT_RISK", [reason("risk", "A"), reason("risk", "B")], pcm)).toEqual({
      label: "Risk dey",
      line: "You reach most of the minimum, but 2 things need your attention.",
    });
    expect(outcomeCopy("CANT_TELL", [], pcm).label).toBe("We no sure");
    expect(reasonCounts(noScore, pcm)).toBe("2 reach · We never check your UTME score");
    expect(fitsNote(noScore, pcm)).toBe("Na only subjects and grades we check — e no be admission offer.");
  });

  it("prints dates the way reason rows do", () => {
    expect(formatDay("2026-12-16")).toBe("16 Dec 2026");
  });

  it("splits a filled template around the one value a page styles", () => {
    expect(splitTemplate("Yours: {score}, below {whose}", { whose: "UI's minimum" }, "score")).toEqual(["Yours: ", ", below UI's minimum"]);
    expect(splitTemplate("Always confirm on {ibass}.", {}, "ibass")).toEqual(["Always confirm on ", "."]);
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
    // The engine's sentences stay in English in every locale.
    expect(nextStep(reworded, [], undefined, true, pcm)).toBe(reworded.text);
    expect(nextStepParts(reworded, [], undefined, true)).toEqual([reworded.text]);
  });

  it("splits out the value the result page circles: the score or grade to aim for", () => {
    const at = (code: keyof typeof below, othersFit: boolean) => {
      const p = below[code];
      const r = checkProfile(profile(p), dataset, { asOf: "2026-12-20" }).verdict.reasons.find((x) => x.code === code)!;
      return nextStepParts(r, p.combo, undefined, othersFit);
    };
    expect(at("SCORE_BELOW_POSTUTME", false)).toEqual(["Aim for ", "200", " or more in UTME 2027."]);
    expect(at("OLEVEL_GRADE_LOW", true)).toEqual([
      "Get at least ",
      "C6",
      " in Mathematics at a resit (WAEC, NECO or GCE), or pick one of the courses below that your grades fit.",
    ]);
    expect(at("OLEVEL_REQUIRED_MISSING", false)).toEqual(["Add ", "Physics", " at a resit (WAEC, NECO or GCE)."]);
  });

  it("words each step in Pidgin around the engine's numbers, grades and subjects", () => {
    const inPidgin = (code: keyof typeof below, othersFit: boolean) => {
      const p = below[code];
      const r = checkProfile(profile(p), dataset, { asOf: "2026-12-20" }).verdict.reasons.find((x) => x.code === code)!;
      return nextStep(r, p.combo, undefined, othersFit, pcm);
    };
    expect(inPidgin("SCORE_BELOW_POSTUTME", true)).toBe("Try get 200 or more for UTME 2027, or pick one of the courses for down wey dey screen people with your score.");
    expect(inPidgin("OLEVEL_GRADE_LOW", false)).toBe("Get at least C6 for Mathematics when you resit (WAEC, NECO or GCE).");
    expect(inPidgin("OLEVEL_REQUIRED_MISSING", true)).toBe("Add Physics when you resit (WAEC, NECO or GCE), or pick one of the courses for down wey your grades fit.");
  });
});

describe("next step when a course takes every credit from one sitting", () => {
  const data = loadDataset();
  const asOf = "2026-12-20";
  // The Law example: one WAEC sitting with Maths D7. UNILAG Law takes its five credits from one sitting.
  const waec = { exam: "WAEC" as const, grades: [
    { subject: "english", grade: "B3" as const },
    { subject: "literature-in-english", grade: "B2" as const },
    { subject: "government", grade: "C4" as const },
    { subject: "crs", grade: "B3" as const },
    { subject: "mathematics", grade: "D7" as const },
  ] };
  const law = (sittings: Profile["olevel"]["sittings"]): Profile => ({
    utme: { combination: ["literature-in-english", "government", "crs"], status: "written", score: 255 },
    olevel: { sittings, awaiting: [] },
    target: { programmeId: "unilag-law" },
  });
  const low = checkProfile(law([waec]), data, { asOf }).verdict.reasons.find((r) => r.code === "OLEVEL_GRADE_LOW")!;

  it("asks for a whole new sitting, not a lone resit", () => {
    expect(nextStep(low, ["literature-in-english", "government", "crs"], undefined, true, DICTIONARIES.en, true)).toBe(
      "Get every credit this course needs in one new sitting (WAEC, NECO or GCE), with at least C6 in Mathematics, or pick one of the courses below that your grades fit.",
    );
    expect(nextStepParts(low, [], undefined, false, pcm, true)).toEqual([
      "Get all the credits wey this course need for one new sitting (WAEC, NECO or GCE), with at least ",
      "C6",
      " for Mathematics.",
    ]);
    const missing: Reason = { area: "olevel", status: "fail", code: "OLEVEL_REQUIRED_MISSING", text: "Further Mathematics is missing from your O'level results; this course needs at least C6." };
    expect(nextStep(missing, [], undefined, false, DICTIONARIES.en, true)).toBe(
      "Get every credit this course needs in one new sitting (WAEC, NECO or GCE), including Further Mathematics.",
    );
  });

  it("matches the engine: a lone Maths resit still fails, a full new sitting fits", () => {
    const resit = { exam: "NECO" as const, grades: [{ subject: "mathematics", grade: "C6" as const }] };
    expect(checkProfile(law([waec, resit]), data, { asOf }).verdict.reasons.map((r) => r.code)).toContain("OLEVEL_SITTINGS");
    const full = { exam: "NECO" as const, grades: waec.grades.map((g) => (g.subject === "mathematics" ? { ...g, grade: "C6" as const } : g)) };
    expect(checkProfile(law([waec, full]), data, { asOf }).verdict.reasons.map((r) => r.code)).toContain("OLEVEL_OK");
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

  it("circles the subject to add, even when a spare subject's name contains it", () => {
    const sciences = { required: ["mathematics", "physics", "chemistry"], oneOf: [] };
    expect(nextStepParts(missing("mathematics"), ["further-mathematics", "physics", "chemistry"], sciences)).toEqual([
      "Replace Further Mathematics with ",
      "Mathematics",
      ` ${deadline}`,
    ]);
  });

  it("keeps the deadline and the engine's own rule sentence in Pidgin", () => {
    expect(nextStep(missing("physics"), ["biology", "chemistry", "economics"], nursing, false, pcm)).toBe(
      "Comot Economics and put Physics for your UTME subjects before registration close on 17 Jan 2027.",
    );
    expect(nextStep(missing("physics"), ["biology", "chemistry"], nursing, false, pcm)).toBe("Add Physics to your UTME subjects before registration close on 17 Jan 2027.");
    const pickOne: Reason = { area: "utme", status: "fail", code: "UTME_ONEOF_UNMET", text: "Choose 1 of Chemistry, Biology as your UTME subjects." };
    expect(nextStep(pickOne)).toBe("Choose 1 of Chemistry, Biology as your UTME subjects before registration closes on 17 Jan 2027.");
    expect(nextStep(pickOne, [], undefined, false, pcm)).toBe("Choose 1 of Chemistry, Biology as your UTME subjects. Do am before registration close on 17 Jan 2027.");
  });
});

describe("the engine's sentences that state no rule", () => {
  // From the engine itself, so a reworded sentence fails here instead of silently staying in English.
  const run = (target: string, score?: number) =>
    checkProfile(profile({ combo: ["biology", "chemistry", "physics"], target, score }), dataset, { asOf: "2026-12-20" });
  const reasonText = (target: string, code: string) => run(target, 250).verdict.reasons.find((r) => r.code === code)!.text;
  const why = (score: number | undefined, programmeId: string) => run("testu-nursing", score).alternatives.find((a) => a.programmeId === programmeId)!.why;

  it("keeps every English sentence exactly as the engine wrote it", () => {
    const texts = [
      ...["testu-nodata", "nope", "testu-unverified", "testu-nursing"].flatMap((target) => run(target, 250).verdict.reasons.map((r) => r.text)),
      ...[undefined, 250].flatMap((score) => run("testu-nursing", score).alternatives.map((a) => a.why)),
    ];
    for (const text of texts) expect(engineText(text)).toBe(text);
  });

  it("words them in Pidgin, the alternative's cut-off note included", () => {
    expect(engineText(reasonText("testu-nodata", "NO_DATA"), pcm)).toBe(pcm.result.engine.noData);
    expect(engineText(reasonText("nope", "UNKNOWN_PROGRAMME"), pcm)).toBe(pcm.result.engine.unknownProgramme);
    expect(engineText(reasonText("testu-unverified", "VERIFY_SOURCE"), pcm)).toBe(pcm.result.engine.verifySource);
    expect(engineText(why(undefined, "otheru-nursing"), pcm)).toBe("Subjects and grades reach the minimum wey dem publish.");
    expect(engineText(why(250, "testu-physiology"), pcm)).toBe(
      "Last cycle, im cut-off for TESTU low pass the one for your course (61 vs 70.5). E reach the minimum wey dem publish.",
    );
  });

  it("leaves a rule line in English, also after the cut-off note", () => {
    const rule = reasonText("testu-nursing", "SCORE_OK");
    expect(engineText(rule, pcm)).toBe(rule);
    expect(engineText(`Lower cut-off last cycle at TESTU (61 vs 70.5). ${rule}`, pcm)).toBe(
      `Last cycle, im cut-off for TESTU low pass the one for your course (61 vs 70.5). ${rule}`,
    );
  });

  it("puts the no-data note in Pidgin as the next step", () => {
    const noData = run("testu-nodata").verdict.reasons[0];
    expect(nextStep(noData)).toBe(noData.text);
    expect(nextStep(noData, [], undefined, false, pcm)).toBe(pcm.result.engine.noData);
  });
});
