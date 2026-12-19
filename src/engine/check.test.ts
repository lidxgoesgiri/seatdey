import { describe, expect, it } from "vitest";
import { checkProfile } from ".";
import { dataset, profile, source } from "./fixtures";

const asOf = "2026-12-16";
const check = (p: Parameters<typeof profile>[0]) => checkProfile(profile(p), dataset, { asOf });
const codes = (r: ReturnType<typeof check>, status?: string) =>
  r.verdict.reasons.filter((x) => !status || x.status === status).map((x) => x.code);

describe("UTME subjects", () => {
  it("does not fit when a required UTME subject is missing, and names it", () => {
    const r = check({ combo: ["biology", "chemistry", "economics"], target: "testu-nursing" });
    expect(r.verdict.outcome).toBe("DOES_NOT_FIT");
    const reason = r.verdict.reasons.find((x) => x.code === "UTME_REQUIRED_MISSING");
    expect(reason?.status).toBe("fail");
    expect(reason?.text).toContain("Physics");
    expect(reason?.subjects).toEqual(["physics"]);
  });

  it("checks choose-from groups: Law needs Literature plus two of its listed subjects", () => {
    const sittings = [{ english: "B3", "literature-in-english": "C4", mathematics: "C6", government: "B2", crs: "C5" } as const];
    const ok = check({ combo: ["literature-in-english", "government", "crs"], target: "testu-law", sittings });
    expect(ok.verdict.outcome).toBe("FITS");
    const r = check({ combo: ["literature-in-english", "government", "physics"], target: "testu-law", sittings });
    expect(r.verdict.outcome).toBe("DOES_NOT_FIT");
    expect(codes(r, "fail")).toEqual(["UTME_ONEOF_UNMET"]);
  });
});

describe("O'level", () => {
  const nursing = { combo: ["biology", "chemistry", "physics"] as [string, string, string], target: "testu-nursing" };
  const law = { combo: ["literature-in-english", "government", "crs"] as [string, string, string], target: "testu-law" };

  it("does not fit when a required subject is below the minimum grade, naming both grades", () => {
    const r = check({ ...nursing, sittings: [{ english: "B3", mathematics: "C4", biology: "B2", chemistry: "C5", physics: "D7" }] });
    expect(r.verdict.outcome).toBe("DOES_NOT_FIT");
    expect(r.verdict.reasons.find((x) => x.code === "OLEVEL_GRADE_LOW")?.text).toBe("You need at least C6 in Physics; your best grade is D7.");
  });

  it("does not fit when the credits only add up across two sittings and the course allows one", () => {
    const r = check({ ...nursing, sittings: [{ english: "B3", mathematics: "C4", biology: "B2" }, { chemistry: "C5", physics: "C6" }] });
    expect(r.verdict.outcome).toBe("DOES_NOT_FIT");
    expect(codes(r, "fail")).toEqual(["OLEVEL_SITTINGS"]);
  });

  it("cites the sitting rule's own source when the brochure does not state it", () => {
    const notice = { ...source(), url: "https://example.edu.ng/one-sitting-notice", quote: "five (5) credits at one sitting" };
    const data = structuredClone(dataset);
    data.institutions[0].programmes.find((p) => p.id === "testu-nursing")!.requirement!.olevel.sittingSource = notice;
    const p = profile({ ...nursing, sittings: [{ english: "B3", mathematics: "C4", biology: "B2" }, { chemistry: "C5", physics: "C6" }] });
    const r = checkProfile(p, data, { asOf });
    expect(r.verdict.reasons.find((x) => x.code === "OLEVEL_SITTINGS")?.source?.url).toBe(notice.url);
  });

  it("accepts six credits from two sittings when the course allows 5 in one or 6 in two, but not five", () => {
    const first = { english: "B3", "literature-in-english": "C4", mathematics: "C6" } as const;
    const ok = check({ ...law, sittings: [first, { government: "B2", crs: "C5", economics: "C4" }] });
    expect(ok.verdict.outcome).toBe("FITS");
    const short = check({ ...law, sittings: [first, { government: "B2", crs: "C5" }] });
    expect(short.verdict.outcome).toBe("DOES_NOT_FIT");
    expect(codes(short, "fail")).toEqual(["OLEVEL_CREDITS_SHORT"]);
  });

  it("is at risk while awaited results could still meet the minimum", () => {
    const r = check({ ...nursing, sittings: [], awaiting: ["english", "mathematics", "biology", "chemistry", "physics"] });
    expect(r.verdict.outcome).toBe("AT_RISK");
    expect(codes(r, "risk")).toEqual(["OLEVEL_AWAITING"]);
  });

  it("is at risk when an awaited result could complete an existing sitting of a one-sitting course", () => {
    const r = check({ ...nursing, sittings: [{ english: "B3", mathematics: "C4", biology: "B2", chemistry: "C5" }], awaiting: ["physics"] });
    expect(r.verdict.outcome).toBe("AT_RISK");
    expect(codes(r, "risk")).toEqual(["OLEVEL_AWAITING"]);
  });

  it("does not fit when even the awaited results could not meet the minimum", () => {
    const r = check({ ...nursing, sittings: [], awaiting: ["english", "mathematics", "biology", "chemistry"] });
    expect(r.verdict.outcome).toBe("DOES_NOT_FIT");
    expect(codes(r, "fail")).toEqual(["OLEVEL_REQUIRED_MISSING"]);
  });
});

describe("data quality", () => {
  const combo: [string, string, string] = ["biology", "chemistry", "physics"];

  it("can't tell when the course has no verified requirement", () => {
    const r = check({ combo, target: "testu-nodata" });
    expect(r.verdict.outcome).toBe("CANT_TELL");
    expect(codes(r)).toEqual(["NO_DATA"]);
  });

  it("can't tell for a course outside the coverage", () => {
    const r = check({ combo, target: "nowhere-medicine" });
    expect(r.verdict.outcome).toBe("CANT_TELL");
    expect(codes(r)).toEqual(["UNKNOWN_PROGRAMME"]);
  });

  it("can't tell when official sources disagree", () => {
    const r = check({ combo, target: "testu-conflict" });
    expect(r.verdict.outcome).toBe("CANT_TELL");
    expect(codes(r, "unknown")).toEqual(["SOURCES_DISAGREE"]);
  });

  it("is at most at risk when a requirement was confirmed by only one source", () => {
    const r = check({ combo, target: "testu-unverified" });
    expect(r.verdict.outcome).toBe("AT_RISK");
    expect(codes(r, "risk")).toEqual(["VERIFY_SOURCE"]);
  });

  it("turns a subject-rule failure into a risk when the institution lists a special consideration", () => {
    const r = check({ combo: ["biology", "chemistry", "mathematics"], target: "testu-special" });
    expect(r.verdict.outcome).toBe("AT_RISK");
    expect(codes(r, "risk")).toEqual(["UTME_REQUIRED_MISSING", "SPECIAL_CONSIDERATION"]);
  });
});

describe("alternatives", () => {
  it("offers a lower cut-off course at the same institution that the profile fits", () => {
    const r = check({ combo: ["biology", "chemistry", "mathematics"], target: "testu-nursing" });
    expect(r.verdict.outcome).toBe("DOES_NOT_FIT");
    expect(r.alternatives.map((a) => [a.programmeId, a.outcome])).toEqual([["testu-physiology", "FITS"]]);
  });

  it("offers the same field at another institution, and drops courses the profile does not fit", () => {
    const r = check({ combo: ["biology", "chemistry", "physics"], target: "testu-nursing", score: 170 });
    expect(r.alternatives.map((a) => [a.programmeId, a.outcome])).toEqual([["otheru-nursing", "AT_RISK"]]);
  });

  it("lists the same course at another institution before other courses that fit equally well", () => {
    const r = check({ combo: ["biology", "chemistry", "physics"], target: "otheru-nursing" });
    expect(r.alternatives[0]).toMatchObject({ programmeId: "testu-nursing", outcome: "FITS" });
  });
});

describe("UTME score", () => {
  it.each([
    [140, "SCORE_BELOW_NATIONAL", "DOES_NOT_FIT"],
    [170, "SCORE_BELOW_POSTUTME", "DOES_NOT_FIT"],
    [230, "SCORE_OK", "FITS"],
  ])("a written score of %i gives %s", (score, code, outcome) => {
    const r = check({ combo: ["biology", "chemistry", "physics"], target: "testu-nursing", score });
    expect(r.verdict.outcome).toBe(outcome);
    expect(codes(r).filter((c) => c.startsWith("SCORE_"))).toEqual([code]);
  });

  it("is at risk when the institution's Post-UTME minimum is unknown, judging the score against the national minimum", () => {
    const r = check({ combo: ["biology", "chemistry", "physics"], target: "otheru-nursing", score: 230 });
    expect(r.verdict.outcome).toBe("AT_RISK");
    expect(codes(r, "risk")).toEqual(["SCORE_POSTUTME_UNKNOWN"]);
    expect(r.verdict.score).toMatchObject({ minUtme: 150, minIsNational: true, lastCutoffs: [] });
  });

  it("is at most at risk when only one source confirms the Post-UTME minimum the score passed", () => {
    const data = structuredClone(dataset);
    data.institutions[0].programmes.find((p) => p.id === "testu-nursing")!.requirement!.postUtme!.source = source(false);
    const p = profile({ combo: ["biology", "chemistry", "physics"], target: "testu-nursing", score: 230 });
    const r = checkProfile(p, data, { asOf });
    expect(r.verdict.outcome).toBe("AT_RISK");
    expect(r.verdict.reasons.filter((x) => x.area === "score").map((x) => [x.code, x.status])).toEqual([
      ["SCORE_OK", "pass"],
      ["VERIFY_SOURCE", "risk"],
      ["FIRST_CHOICE", "info"],
      ["CUTOFF_AGGREGATE", "info"],
    ]);
    // Without a score nothing rests on that minimum yet, so subjects and grades alone can still fit.
    expect(checkProfile(profile({ combo: ["biology", "chemistry", "physics"], target: "testu-nursing" }), data, { asOf }).verdict.outcome).toBe("FITS");
  });

  it("warns a candidate who has not written UTME that the institution's own minimum was not found", () => {
    const r = check({ combo: ["biology", "chemistry", "physics"], target: "otheru-nursing" });
    expect(r.verdict.reasons.find((x) => x.code === "SCORE_TARGET")?.text).toContain("couldn't find OTHERU's own Post-UTME minimum");
  });
});

describe("alternatives for a candidate without a UTME score", () => {
  it("say only subjects and grades were checked", () => {
    const r = check({ combo: ["biology", "chemistry", "physics"], target: "otheru-nursing" });
    expect(r.alternatives[0]).toMatchObject({ programmeId: "testu-nursing", outcome: "FITS", why: "Subjects and grades meet the published minimums." });
  });
});

describe("a profile that meets every published minimum", () => {
  it("fits, and tells a candidate who has not written UTME the score, first-choice rule and last cut-off", () => {
    const r = check({ combo: ["biology", "chemistry", "physics"], target: "testu-nursing" });
    expect(r.verdict.outcome).toBe("FITS");
    expect(codes(r, "pass")).toContain("UTME_OK");
    expect(codes(r, "info")).toEqual(["SCORE_TARGET", "FIRST_CHOICE", "CUTOFF_AGGREGATE"]);
    expect(r.verdict.score).toEqual({
      minUtme: 200,
      minIsNational: false,
      cycle: 2026,
      firstChoiceOnly: true,
      lastCutoffs: [{ list: "merit", value: 70.5, cycle: 2025, formula: "UTME 50% + O'level 20% + Post-UTME 30%" }],
    });
  });
});
