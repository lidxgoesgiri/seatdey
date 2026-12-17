import { describe, expect, it } from "vitest";
import { dataset } from "@/engine/fixtures";
import { sourcesRead } from "./catalog";

const withDates = (...dates: string[]) => {
  const d = structuredClone(dataset);
  const programmes = d.institutions.flatMap((i) => i.programmes).filter((p) => p.requirement);
  dates.forEach((date, i) => {
    programmes[i].requirement!.utme.source.accessed = date;
  });
  return d;
};

describe("sourcesRead", () => {
  it("names one day when every source was read the same day", () => {
    expect(sourcesRead(dataset)).toBe("16 Dec 2026");
  });

  it("shortens a range within one month", () => {
    expect(sourcesRead(withDates("2026-12-17"))).toBe("16–17 Dec 2026");
  });

  it("spells out both ends across months", () => {
    expect(sourcesRead(withDates("2027-01-03"))).toBe("16 Dec 2026 – 3 Jan 2027");
  });
});
