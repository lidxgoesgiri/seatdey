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

  it("takes the course from the parts without grades when no sentence says what the candidate wants", () => {
    const programmes = [
      ...catalog[0].programmes,
      { id: "unilag-mathematics", name: "Mathematics", aliases: ["Maths"], fieldId: "sciences", requirement: null },
      { id: "unilag-law", name: "Law", aliases: [], fieldId: "law", requirement: null },
    ];
    const r = parseWithRules("Maths B3, English C4. Law for UNILAG", [{ ...catalog[0], programmes }]);
    expect(r.draft.target.programmeId).toBe("unilag-law");
  });
});
