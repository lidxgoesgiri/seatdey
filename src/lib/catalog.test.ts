import { describe, expect, it } from "vitest";
import { SUBJECTS } from "@/contracts";
import { loadDataset } from "@/data/load";
import { dataset } from "@/engine/fixtures";
import { olevelText, requirementStatus, sourcesRead, utmeParts } from "./catalog";

describe("requirement text on the real dataset", () => {
  const programmes = loadDataset().institutions.flatMap((i) => i.programmes);
  const withRule = programmes.flatMap((p) => (p.requirement ? [{ id: p.id, r: p.requirement }] : []));
  const subjectNames = new Set(SUBJECTS.map((s) => s.name));

  it.each(withRule.map((x) => [x.id, x] as const))("%s: UTME adds up to four subjects, with no empty slot or repeat", (_, { r }) => {
    const parts = utmeParts(r.utme);
    const count = parts.reduce((n, part) => n + (Number(/^(?:any )?(\d+) /.exec(part)?.[1]) || 1), 0);
    expect(count).toBe(4);
    const singles = parts.filter((p) => !/^(any )?\d+ /.test(p));
    const members = parts.filter((p) => /^\d+ of /.test(p)).flatMap((p) => p.replace(/^\d+ of /, "").split(", "));
    // Every name is a real subject (no empty slot), and a subject named on its own never reappears inside an "N of" group.
    for (const name of [...singles, ...members]) expect(subjectNames).toContain(name);
    for (const name of singles) expect(members).not.toContain(name);
    expect(olevelText(r.olevel)).not.toMatch(/, ,|,\s*$|\+\s*$|of\s*$/);
  });

  it("explains rules that leave subjects to the candidate", () => {
    const rule = (id: string) => withRule.find((x) => x.id === id)!.r;
    expect(utmeParts(rule("ui-law").utme)).toEqual(["English Language", "any 3 other subjects"]);
    expect(utmeParts(rule("unilag-banking-and-finance").utme)).toEqual(["English Language", "Mathematics", "Economics", "any 1 other subject"]);
    expect(utmeParts(rule("unn-law").utme)).toEqual(["English Language", "Literature in English", expect.stringMatching(/^2 of Government, History, /)]);
    expect(utmeParts(rule("ui-political-science").utme)).toEqual([
      "English Language",
      "1 of Government, History",
      expect.stringMatching(/^2 of Literature in English, Government, History, /),
    ]);
  });

  it("reads each course's status the way the engine does", () => {
    const status = (id: string) => requirementStatus(programmes.find((p) => p.id === id)!.requirement);
    expect(status("unilag-nursing-science")).toBe("Verified");
    expect(status("ui-political-science")).toBe("One source");
    expect(status("ui-philosophy")).toBe("Can't tell");
    expect(programmes.some((p) => requirementStatus(p.requirement) === "Sources disagree")).toBe(true);
  });
});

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
