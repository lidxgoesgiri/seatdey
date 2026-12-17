import { describe, expect, it } from "vitest";
import type { Reason } from "@/contracts";
import { fitsNote, outcomeCopy, reasonCounts } from "./copy";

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
    expect(outcomeCopy("FITS", scored).line).toBe("You meet the published minimums for this course. This is not an admission offer.");
    expect(fitsNote(scored)).toBe("Meets published minimums — not an admission offer.");
  });
});
