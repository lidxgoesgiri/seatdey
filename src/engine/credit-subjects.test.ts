import { describe, expect, it } from "vitest";
import type { Profile } from "@/contracts";
import { loadDataset } from "@/data/load";
import { checkProfile, creditCounter } from "@/engine";

const data = loadDataset();
const asOf = "2026-12-20";

// The Law example: Maths D7 rules out UNILAG; the fifth credit decides UI. Only the extra credit changes between cases.
const lawProfile = (extra: { subject: string; grade: "C5" }[], target = "unilag-law"): Profile => ({
  utme: { combination: ["literature-in-english", "government", "crs"], status: "written", score: 255 },
  olevel: {
    sittings: [
      {
        exam: "WAEC",
        grades: [
          { subject: "english", grade: "B3" },
          { subject: "literature-in-english", grade: "B2" },
          { subject: "government", grade: "C4" },
          { subject: "crs", grade: "B3" },
          { subject: "mathematics", grade: "D7" },
          ...extra,
        ],
      },
    ],
    awaiting: [],
  },
  target: { programmeId: target },
});

const uiLaw = (extra: { subject: string; grade: "C5" }[]) => {
  const direct = checkProfile(lawProfile(extra, "ui-law"), data, { asOf }).verdict;
  const offered = checkProfile(lawProfile(extra), data, { asOf }).alternatives.find((a) => a.programmeId === "ui-law");
  return { direct, offered: offered?.outcome };
};

describe("credits an institution doesn't count (UI's list of matriculating subjects)", () => {
  it("counts an Economics credit, so UI Law fits and is offered from UNILAG", () => {
    const { direct, offered } = uiLaw([{ subject: "economics", grade: "C5" }]);
    expect(direct.outcome).toBe("FITS");
    expect(offered).toBe("FITS");
  });

  it("leaves a Marketing credit out, says why, and stops offering UI Law", () => {
    const { direct, offered } = uiLaw([{ subject: "marketing", grade: "C5" }]);
    expect(direct.outcome).toBe("DOES_NOT_FIT");
    const codes = direct.reasons.map((r) => r.code);
    expect(codes).toContain("OLEVEL_CREDITS_SHORT");
    const note = direct.reasons.find((r) => r.code === "OLEVEL_NOT_COUNTED");
    expect(note?.status).toBe("info");
    expect(note?.text).toBe("UI doesn't count Marketing toward these credits: it isn't on its list of matriculating subjects.");
    expect(note?.source?.url).toContain("admissions.ui.edu.ng");
    expect(offered).toBeUndefined();
  });

  it("still fits with five counted credits and a Marketing credit besides", () => {
    const { direct, offered } = uiLaw([
      { subject: "economics", grade: "C5" },
      { subject: "marketing", grade: "C5" },
    ]);
    expect(direct.outcome).toBe("FITS");
    expect(direct.reasons.map((r) => r.code)).not.toContain("OLEVEL_NOT_COUNTED");
    expect(offered).toBe("FITS");
  });

  it("counts a listed-out subject for a course whose own requirement names it, and nowhere without a list", () => {
    const ui = data.institutions.find((i) => i.id === "ui")!;
    const programme = (id: string) => ui.programmes.find((p) => p.id === id)!.requirement!.olevel;
    expect(creditCounter(programme("ui-marketing-and-consumer-studies"), ui)("marketing")).toBe(true);
    expect(creditCounter(programme("ui-law"), ui)("marketing")).toBe(false);
    expect(creditCounter(programme("ui-law"), ui)("economics")).toBe(true);
    const unilag = data.institutions.find((i) => i.id === "unilag")!;
    expect(creditCounter(unilag.programmes.find((p) => p.id === "unilag-law")!.requirement!.olevel, unilag)("marketing")).toBe(true);
  });
});
