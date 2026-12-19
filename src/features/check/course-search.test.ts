import { describe, expect, it } from "vitest";
import { loadDataset } from "@/data/load";
import { courseKeywords, matchesCourse } from "./course-search";

const courses = loadDataset().institutions.flatMap((inst) => inst.programmes.map((p) => ({ id: p.id, name: p.name, keywords: courseKeywords(p, inst) })));
const search = (text: string) => courses.filter((c) => matchesCourse(text, c.keywords)).map((c) => c.id);

describe("course search", () => {
  it("finds nothing for a course we don't cover, so the empty state shows", () => {
    expect(search("Engineering")).toEqual([]);
    expect(search("Mass Comm")).toEqual([]);
  });

  it("matches the start of a word, so a short search finds every course that begins with it", () => {
    const medicine = courses.filter((c) => c.name.includes("Medicine")).map((c) => c.id);
    expect(medicine.length).toBeGreaterThan(1);
    expect(search("med")).toEqual(expect.arrayContaining(medicine));
    // The rest are courses with another word starting "med", such as Medical Laboratory Science.
    for (const id of search("med")) expect(courses.find((c) => c.id === id)!.keywords.join(" ")).toMatch(/\bmed/i);
  });

  it("narrows by school when both are typed, in any case and with any punctuation", () => {
    expect(search("unilag law")).toEqual(["unilag-law"]);
    expect(search("ui pharm")).toEqual(["ui-pharmacy"]);
    expect(search("U.I. PHARM")).toEqual(["ui-pharmacy"]);
  });

  it("reads course aliases", () => {
    const computerScience = courses.filter((c) => c.name.startsWith("Computer Science")).map((c) => c.id);
    expect(computerScience.length).toBeGreaterThan(1);
    expect(search("comp sci").sort()).toEqual(computerScience.sort());
    expect(search("mbbs")).toEqual(courses.filter((c) => c.name === "Medicine and Surgery").map((c) => c.id));
  });
});
