// Properties that must hold for every course in the real dataset, not just the golden cases.
import { describe, expect, it } from "vitest";
import { SUBJECTS, UTME_SUBJECT_IDS, type Profile, type Requirement } from "@/contracts";
import { loadDataset } from "@/data/load";
import { requirementStatus, verifiedSource } from "@/lib/catalog";
import { checkProfile } from ".";

const data = loadDataset();
const asOf = "2026-12-19";
const programmes = data.institutions.flatMap((i) => i.programmes);

/** Three UTME subjects that meet the rule: required ones, then each group in turn, then any free slot. */
function combinationFor(utme: Requirement["utme"]): string[] {
  const picked = utme.required.filter((s) => s !== "english");
  const take = (from: string[], n: number) => picked.push(...from.filter((s) => s !== "english" && UTME_SUBJECT_IDS.has(s) && !picked.includes(s)).slice(0, n));
  for (const g of utme.oneOf) take(g.from, g.pick);
  take([...UTME_SUBJECT_IDS], 3 - picked.length);
  return picked;
}

/** A candidate with every O'level subject at A1 in one sitting and the given UTME score. */
function bestCase(programmeId: string, requirement: Requirement, score?: number): Profile {
  return {
    utme: { combination: combinationFor(requirement.utme) as Profile["utme"]["combination"], status: score === undefined ? "planned" : "written", score },
    olevel: { sittings: [{ exam: "WAEC", grades: SUBJECTS.map((s) => ({ subject: s.id, grade: "A1" as const })) }], awaiting: [] },
    target: { programmeId },
  };
}

const withRules = programmes.flatMap((p) => (p.requirement ? [{ id: p.id, requirement: p.requirement }] : []));

describe("a candidate who meets every published minimum", () => {
  it.each(withRules.map((p) => [p.id, p] as const))("%s: Fits only when every rule passed is confirmed by two official sources", (_, p) => {
    const { verdict } = checkProfile(bestCase(p.id, p.requirement, 400), data, { asOf });
    const codes = verdict.reasons.map((r) => r.code);
    expect(codes).toEqual(expect.arrayContaining(["UTME_OK", "OLEVEL_OK"]));
    const status = requirementStatus(p.requirement);
    if (status === "Sources disagree") expect(verdict.outcome).toBe("CANT_TELL");
    else if (status === "One source") expect(verdict.outcome).toBe("AT_RISK");
    else expect(["FITS", "AT_RISK"]).toContain(verdict.outcome);
    if (verdict.outcome === "FITS")
      for (const r of verdict.reasons.filter((x) => x.status === "pass")) expect(r.source && verifiedSource(r.source), `${r.code} rests on one source`).toBe(true);
  });

  // The counts evidence/coverage-2026-12-19.md cites; a data change that moves them must update that file too.
  it("reaches Fits at 34 courses with a UTME score and at 43 before writing UTME", () => {
    const tally = (score?: number) =>
      withRules.reduce<Record<string, number>>((n, p) => {
        const outcome = checkProfile(bestCase(p.id, p.requirement, score), data, { asOf }).verdict.outcome;
        return { ...n, [outcome]: (n[outcome] ?? 0) + 1 };
      }, {});
    expect(tally(400)).toEqual({ FITS: 34, AT_RISK: 36, CANT_TELL: 1 });
    expect(tally()).toEqual({ FITS: 43, AT_RISK: 27, CANT_TELL: 1 });
  });

  it("gets Can't tell for every course without confirmed requirements", () => {
    const missing = programmes.filter((p) => !p.requirement);
    expect(missing.length).toBeGreaterThan(0);
    for (const p of missing) {
      const profile = bestCase(p.id, withRules[0].requirement, 400);
      expect(checkProfile(profile, data, { asOf }).verdict.outcome).toBe("CANT_TELL");
    }
  });
});

describe("alternatives", () => {
  // Best-case candidates at a high and a below-minimum score, plus the one-tap demos: targets that fit and that don't.
  const profiles = [
    ...withRules.flatMap((p) => [bestCase(p.id, p.requirement, 400), bestCase(p.id, p.requirement, 180)]),
    ...data.demos.map((d) => d.profile),
  ];

  it("are each the engine's own verdict for that course, never Does not fit, never the target, never repeated", () => {
    let seen = 0;
    for (const profile of profiles) {
      const { alternatives } = checkProfile(profile, data, { asOf });
      const ids = alternatives.map((a) => a.programmeId);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids).not.toContain(profile.target.programmeId);
      for (const alt of alternatives) {
        expect(alt.outcome).not.toBe("DOES_NOT_FIT");
        const own = checkProfile({ ...profile, target: { programmeId: alt.programmeId } }, data, { asOf }).verdict.outcome;
        expect(alt.outcome, `${profile.target.programmeId} → ${alt.programmeId}`).toBe(own);
        seen++;
      }
    }
    expect(seen).toBeGreaterThan(100);
  });
});
