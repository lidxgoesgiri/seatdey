import { describe, expect, it } from "vitest";
import type { InstitutionFile } from "@/contracts";
import { redactPii } from "./pii";
import { parseWithRules } from "./rules";

const catalog: InstitutionFile[] = [
  {
    id: "unilag",
    name: "University of Lagos",
    shortName: "UNILAG",
    aliases: ["Lagos University"],
    programmes: [
      { id: "unilag-nursing-science", name: "Nursing Science", aliases: ["Nursing"], fieldId: "med-pharm-health", requirement: null },
      { id: "unilag-computer-science", name: "Computer Science", aliases: [], fieldId: "sciences", requirement: null },
    ],
  },
  {
    id: "ui",
    name: "University of Ibadan",
    shortName: "UI",
    aliases: ["Ibadan"],
    programmes: [{ id: "ui-nursing-science", name: "Nursing Science", aliases: ["Nursing"], fieldId: "med-pharm-health", requirement: null }],
  },
];

describe("redactPii", () => {
  it("removes phone numbers, emails, registration numbers and introduced names", () => {
    const { text, redactions } = redactPii(
      "My name is Ada Okafor, call 08031234567 or +2349012345678, mail ada.o@gmail.com, reg no 20261234567AB",
    );
    expect(text).not.toMatch(/Ada|0803|234901|gmail|20261234567/);
    expect(redactions).toBe(5);
  });

  it("removes phone numbers written in groups", () => {
    const { text, redactions } = redactPii("Call 0803 123 4567, 0812-345-6789 or +234 803 123 4567. I score 255.");
    expect(text).not.toMatch(/0803|0812|234 803|4567|6789/);
    expect(text).toContain("I score 255.");
    expect(redactions).toBe(3);
  });

  it("keeps course words and lowercase phrases that only look like introductions", () => {
    const keep = new Set(["nursing"]);
    expect(redactPii("I am Nursing aspirant and I am awaiting result", keep).text).toBe("I am Nursing aspirant and I am awaiting result");
  });
});

describe("parseWithRules", () => {
  it("reads a Pidgin message into grades, UTME subjects, score and target", () => {
    const r = parseWithRules(
      "I get B3 for maths, C4 english, A1 biology, B2 chem and C5 physics for WAEC. My JAMB subjects na English, Bio, Chem and Physics. I score 245 for jamb. I wan read Nursing for UNILAG.",
      catalog,
    );
    expect(r.draft.olevel.exam).toBe("WAEC");
    expect(r.draft.olevel.grades).toEqual([
      { subject: "mathematics", grade: "B3" },
      { subject: "english", grade: "C4" },
      { subject: "biology", grade: "A1" },
      { subject: "chemistry", grade: "B2" },
      { subject: "physics", grade: "C5" },
    ]);
    expect(r.unresolved).toEqual([]);
    expect(r.draft.utme.combination).toEqual(["biology", "chemistry", "physics"]);
    expect(r.draft.utme).toMatchObject({ score: 245, status: "written" });
    expect(r.draft.target).toEqual({ institutionId: "unilag", programmeId: "unilag-nursing-science" });
  });

  it("reads the short Pidgin \"never out\" as an awaited result, as the grade picker words it", () => {
    const r = parseWithRules("A1 in maths and B2 in english. My physics never out.", catalog);
    expect(r.draft.olevel.awaiting).toEqual(["physics"]);
  });

  it("reads \"still waiting for\" and \"not yet out\" as awaited results, not as missing subjects", () => {
    const waiting = parseWithRules("B3 maths, C4 english, C5 physics for WAEC. I am still waiting for my WAEC result in biology and chemistry.", catalog);
    expect(waiting.draft.olevel.awaiting).toEqual(["biology", "chemistry"]);
    expect(parseWithRules("B3 maths, C4 english. My chemistry result is not yet out.", catalog).draft.olevel.awaiting).toEqual(["chemistry"]);
  });

  it("pairs two grades in one segment in order, and marks awaiting results", () => {
    const r = parseWithRules("A1 in maths and B2 in english. My physics result never come out.", catalog);
    expect(r.draft.olevel.grades).toEqual([
      { subject: "mathematics", grade: "A1" },
      { subject: "english", grade: "B2" },
    ]);
    expect(r.draft.olevel.awaiting).toEqual(["physics"]);
    expect(r.draft.utme.status).toBe("planned");
  });

  it("does not pick a programme when the course exists at several schools and none is named", () => {
    const r = parseWithRules("I want to study Nursing", catalog);
    expect(r.draft.target.programmeId).toBeUndefined();
    expect(r.warnings.join(" ")).toMatch(/school/);
  });

  it("rejects O'level-only subjects in the UTME combination", () => {
    const r = parseWithRules("My UTME subjects are Civic Education, Economics and Government", catalog);
    expect(r.draft.utme.combination).toEqual(["economics", "government"]);
    expect(r.unresolved[0]).toMatch(/Civic Education is not a UTME subject/);
  });

  it("reads UTME subjects named in the sentence after the UTME, but not WAEC subjects", () => {
    const utme = parseWithRules("I scored 214 in UTME. My subjects were English, Literature in English, Government and CRS.", catalog);
    expect(utme.draft.utme).toMatchObject({ score: 214, combination: ["literature-in-english", "government", "crs"] });
    const waec = parseWithRules("I scored 214 in UTME. My WAEC subjects are English, Mathematics and Biology.", catalog);
    expect(waec.draft.utme.combination).toEqual([]);
  });

  it("warns that the sittings need checking when results come from more than one exam, including WAEC and GCE", () => {
    const warns = (text: string) => parseWithRules(text, catalog).warnings.some((w) => /more than one exam/i.test(w));
    expect(warns("WAEC: English B3, Maths C4, Biology B2. NECO: Chemistry C5, Physics C6.")).toBe(true);
    // WAEC's school exam and its private GCE are two sittings, even though both are WAEC results.
    expect(warns("WAEC: English B3, Maths C4, Biology B2. GCE: Chemistry C5, Physics C6.")).toBe(true);
    expect(warns("WAEC: English B3, Maths C4, Biology B2, Chemistry C5, Physics C6.")).toBe(false);
  });

  it("warns when one exam board was sat twice, which merged grades would hide", () => {
    const warns = (text: string) => parseWithRules(text, catalog).warnings.some((w) => /more than one exam/i.test(w));
    expect(warns("First sitting WAEC: English B3, Maths C4, Biology B2. Second sitting WAEC: Chemistry C5, Physics C6.")).toBe(true);
    expect(warns("NECO 2024: English B3, Maths C4. NECO 2025: Chemistry C5, Physics C6.")).toBe(true);
    expect(warns("I write WAEC two times. English B3, Maths C4, Physics C6.")).toBe(true);
    expect(warns("My 2 sittings: English B3, Maths C4, Physics C6.")).toBe(true);
    expect(warns("I get two sitting: English B3, Maths C4, Physics C6.")).toBe(true);
    // One exam, however it is written, and other things done twice, are not a second sitting.
    expect(warns("My WAEC (WASSCE) result: English B3, Maths C4, Physics C6, all in one sitting.")).toBe(false);
    expect(warns("I wrote JAMB twice. WAEC: English B3, Maths C4, Physics C6.")).toBe(false);
  });

  it("reads shorthand in any letter case", () => {
    const r = parseWithRules("MATHS b2, ENG c4, PHYSIC B3, CHEM c5, LIT IN ENG A1. JAMB: eng, PHYSIC, chem, COMP SCI. i wan read NURSING for unilag", catalog);
    expect(r.draft.olevel.grades.map((g) => `${g.subject} ${g.grade}`)).toEqual(["mathematics B2", "english C4", "physics B3", "chemistry C5", "literature-in-english A1"]);
    expect(r.draft.utme.combination).toEqual(["physics", "chemistry", "computer-studies"]);
    expect(r.draft.target.programmeId).toBe("unilag-nursing-science");
  });

  it("never turns an invalid grade into a valid one", () => {
    const r = parseWithRules("Maths B1, English C4, Biology G7, Chemistry C10, Physics A0", catalog);
    expect(r.draft.olevel.grades).toEqual([{ subject: "english", grade: "C4" }]);
  });

  it("does not read a phone number as a UTME score", () => {
    const r = parseWithRules("My number na 08031234567 and I get B3 maths. I wan read Nursing for UNILAG", catalog);
    expect(r.draft.utme.score).toBeUndefined();
    expect(r.draft.utme.status).toBe("planned");
  });

  it("never reads a phone number written in groups as a UTME score, nor lists its digits", () => {
    for (const phone of ["0803 123 4567", "0803-123-4567", "+234 803 123 4567"]) {
      const r = parseWithRules(`My number na ${phone}. JAMB: maths, physics, chem`, catalog);
      expect(r.draft.utme.score).toBeUndefined();
      expect(r.unresolved).toEqual([]);
    }
  });

  it("lists a bare number it can't place under unresolved instead of guessing it is the UTME score", () => {
    const r = parseWithRules("I get B3 maths, C4 english, B2 biology, C5 chemistry, C6 physics. My jamb: maths, physics, chem. 260", catalog);
    expect(r.unresolved).toEqual(["260"]);
    expect(r.draft.utme.score).toBeUndefined();
    expect(r.draft.utme).toMatchObject({ combination: ["mathematics", "physics", "chemistry"], status: "planned" });
    // A number the message calls a score is still read, and neither it nor the 400 it is out of is listed.
    const said = parseWithRules("I score 255 for jamb. My jamb score na 255 out of 400.", catalog);
    expect(said.draft.utme.score).toBe(255);
    expect(said.unresolved).toEqual([]);
  });

  it("takes the course from the parts without grades when no sentence says what the candidate wants", () => {
    const programmes = [
      ...catalog[0].programmes,
      { id: "unilag-mathematics", name: "Mathematics", aliases: ["Maths"], fieldId: "sciences", requirement: null },
      { id: "unilag-law", name: "Law", aliases: [], fieldId: "law", requirement: null },
    ];
    const r = parseWithRules("Maths B3, English C4. Law for UNILAG", [{ ...catalog[0], programmes }]);
    expect(r.draft.target.programmeId).toBe("unilag-law");
  });

  it("never takes a graded O'level subject for the course when no course is named", () => {
    const programmes = [...catalog[0].programmes, { id: "unilag-mathematics", name: "Mathematics", aliases: ["Maths"], fieldId: "sciences", requirement: null }];
    const r = parseWithRules("I get A1 maths, B3 english for UNILAG", [{ ...catalog[0], programmes }]);
    expect(r.draft.target.programmeId).toBeUndefined();
    expect(r.draft.olevel.grades).toHaveLength(2);
    expect(r.warnings).toEqual([]);
  });
});
