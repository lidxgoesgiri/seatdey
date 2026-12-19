import { describe, expect, it } from "vitest";
import type { InstitutionFile } from "@/contracts";
import { parseProfile } from ".";
import type { Adapter, ModelReading } from "./reading";
import { TWO_EXAMS } from "./rules";

const institutions: InstitutionFile[] = [
  {
    id: "unilag",
    name: "University of Lagos",
    shortName: "UNILAG",
    aliases: [],
    programmes: [{ id: "unilag-nursing-science", name: "Nursing Science", aliases: ["Nursing"], fieldId: "med-pharm-health", requirement: null }],
  },
];

const reading: ModelReading = {
  olevelGrades: [
    { subject: "mathematics", grade: "B3" },
    { subject: "mathematics", grade: "A1" },
  ],
  awaitingSubjects: ["physics", "mathematics"],
  utmeSubjects: ["english", "biology", "chemistry", "physics", "civic-education"],
  utmeScore: 251,
  exam: "NECO",
  institutionName: "UNILAG",
  courseName: "Nursing",
};

const fake = (behaviour: "ok" | "throw" | "hang", seen?: string[]): Adapter => ({
  name: "fake",
  timeoutMs: 50,
  read: (text, signal) => {
    seen?.push(text);
    if (behaviour === "throw") return Promise.reject(new Error("429 from provider"));
    if (behaviour === "hang")
      return new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason)));
    return Promise.resolve(reading);
  },
});

describe("parseProfile", () => {
  it("uses the first adapter that returns something usable, applying the same rules as the parser", async () => {
    const r = await parseProfile("anything", { adapters: [fake("ok")], institutions });
    expect(r.provider).toBe("fake");
    expect(r.profile.olevel.grades).toEqual([{ subject: "mathematics", grade: "B3" }]);
    expect(r.profile.olevel.awaiting).toEqual(["physics"]);
    expect(r.profile.utme).toEqual({ combination: ["biology", "chemistry", "physics"], score: 251, status: "written" });
    expect(r.profile.target).toEqual({ institutionId: "unilag", programmeId: "unilag-nursing-science" });
  });

  it("falls back to the rules-based parser when adapters fail or time out", async () => {
    const r = await parseProfile("A1 maths, B2 english. I wan read Nursing for UNILAG", { adapters: [fake("throw"), fake("hang")], institutions });
    expect(r.provider).toBe("rules");
    expect(r.profile.olevel.grades).toHaveLength(2);
    expect(r.profile.target.programmeId).toBe("unilag-nursing-science");
  });

  it("never sends phone numbers or emails to an adapter", async () => {
    const seen: string[] = [];
    await parseProfile("Call 08031234567 or ada@mail.com. A1 maths", { adapters: [fake("ok", seen)], institutions });
    expect(seen[0]).not.toMatch(/0803|ada@/);
  });

  it("removes an introduced name and a phone number before any adapter reads the message, and keeps the course", async () => {
    const seen: string[] = [];
    await parseProfile("My name is Chioma Okeke, my number na +2348031234567. A1 maths. I wan read Nursing for UNILAG", { adapters: [fake("ok", seen)], institutions });
    expect(seen[0]).not.toMatch(/Chioma|Okeke|803123/);
    expect(seen[0]).toMatch(/Nursing for UNILAG/);
  });

  it("falls back to the rules-based parser when an adapter reads nothing usable", async () => {
    const empty: Adapter = { name: "fake", timeoutMs: 50, read: async () => ({ ...reading, olevelGrades: [], awaitingSubjects: [], utmeSubjects: [], utmeScore: null, institutionName: null, courseName: null }) };
    const r = await parseProfile("A1 maths, B2 english. I wan read Nursing for UNILAG", { adapters: [empty], institutions });
    expect(r.provider).toBe("rules");
    expect(r.profile.olevel.grades).toHaveLength(2);
  });

  it("rejects empty, oversized and unreadable text with typed errors", async () => {
    await expect(parseProfile("   ", { adapters: [], institutions })).rejects.toMatchObject({ code: "BAD_INPUT" });
    await expect(parseProfile("x".repeat(1001), { adapters: [], institutions })).rejects.toMatchObject({ code: "TOO_LARGE" });
    await expect(parseProfile("hello there", { adapters: [], institutions })).rejects.toMatchObject({ code: "PARSE_UNUSABLE" });
  });

  it("warns about two exams when a model reads the message, as the rules reader does", async () => {
    const r = await parseProfile("WAEC: English B3, Maths C4. NECO: Physics C6. I wan read Nursing for UNILAG", { adapters: [fake("ok")], institutions });
    expect(r.provider).toBe("fake");
    expect(r.warnings).toContain(TWO_EXAMS);
    const one = await parseProfile("WAEC: English B3, Maths C4. I wan read Nursing for UNILAG", { adapters: [fake("ok")], institutions });
    expect(one.warnings).not.toContain(TWO_EXAMS);
  });
});
