import { describe, expect, it } from "vitest";
import { SUBJECTS, UTME_SUBJECT_IDS } from "@/contracts";
import { validateDataset, type RawDataset } from "./validate";

const src = (extra: object = {}) => ({
  url: "https://ibass.jamb.gov.ng/brochure-courses?id=494",
  accessed: "2026-12-16",
  quote: "English Language, Biology, Chemistry and Physics.",
  kind: "official",
  edition: "IBASS live 2027",
  ...extra,
});
const checked = () => src({ secondCheck: { url: "https://unilag.edu.ng/x", edition: "UNILAG notice 2026/27", accessed: "2026-12-16", agrees: true } });

const dataset = (): RawDataset => ({
  national: [{ cycle: 2026, minUtme: { degree: 150, nursingCollege: 150, nd: 100 }, minAge: "16 by 30 Sep", source: src() }],
  fields: [{ id: "health", name: "Medicine, Pharmacy and Health Sciences" }],
  demoProfiles: [
    {
      id: "nursing-no-physics",
      label: "Nursing · no Physics in UTME",
      expectedOutcome: "DOES_NOT_FIT",
      profile: {
        utme: { combination: ["biology", "chemistry", "economics"], status: "planned" },
        olevel: { sittings: [], awaiting: [] },
        target: { programmeId: "unilag-nursing" },
      },
    },
  ],
  institutions: {
    unilag: {
      id: "unilag",
      name: "University of Lagos",
      shortName: "UNILAG",
      aliases: ["lagos"],
      programmes: [
        {
          id: "unilag-nursing",
          name: "Nursing Science",
          aliases: [],
          fieldId: "health",
          requirement: {
            cycle: 2027,
            utme: { required: ["biology", "chemistry", "physics"], oneOf: [], source: checked() },
            olevel: {
              sittingOptions: [{ maxSittings: 1, minCredits: 5 }],
              required: [{ subject: "english", minGrade: "C6" }],
              oneOf: [],
              source: checked(),
            },
            considerations: [],
            conflicts: [],
            postUtme: { cycle: 2026, minUtme: 200, firstChoiceOnly: true, source: src() },
            cutoffs: [],
          },
        },
      ],
    },
  },
});

describe("validateDataset", () => {
  it("accepts a consistent dataset", () => {
    expect(validateDataset(dataset(), "2026-12-16")).toEqual({ errors: [], warnings: [] });
  });

  it("rejects a demo on a programme whose sources were not second-checked", () => {
    const d = dataset();
    const prog = (d.institutions.unilag as { programmes: { requirement: { utme: { source: object } } }[] }).programmes[0];
    prog.requirement.utme.source = src();
    expect(validateDataset(d, "2026-12-16").errors).toEqual([expect.stringContaining('demo "nursing-no-physics"')]);
  });

  it("reports missing files, unknown fields and duplicate ids", () => {
    const d = dataset();
    d.national = undefined;
    const inst = d.institutions.unilag as { programmes: { id: string; fieldId: string }[] };
    inst.programmes.push({ ...inst.programmes[0], fieldId: "law" });
    const { errors } = validateDataset(d, "2026-12-16");
    expect(errors).toContain("national.json: file missing");
    expect(errors).toContain('duplicate programme id "unilag-nursing"');
    expect(errors).toContain('unilag-nursing: unknown fieldId "law"');
  });

  it("rejects a UTME rule that needs more than three subjects besides English", () => {
    const d = dataset();
    const prog = (d.institutions.unilag as { programmes: { requirement: { utme: { required: string[]; oneOf: object[] } } }[] }).programmes[0];
    prog.requirement.utme.required = ["literature-in-english"];
    prog.requirement.utme.oneOf = [{ pick: 3, from: ["literature-in-english", "government", "history", "crs"] }];
    expect(validateDataset(d, "2026-12-16").errors).toContain("unilag-nursing: UTME rule needs 4 subjects besides English, but UTME has room for 3");
  });

  it("rejects groups that repeat a required subject or can never be filled", () => {
    const d = dataset();
    const req = (d.institutions.unilag as { programmes: { requirement: { utme: { required: string[]; oneOf: object[] }; olevel: { oneOf: object[] } } }[] })
      .programmes[0].requirement;
    req.utme.required = ["literature-in-english"];
    req.utme.oneOf = [{ pick: 2, from: ["literature-in-english", "english", "government"] }];
    req.olevel.oneOf = [{ pick: 1, from: ["english", "mathematics"], minGrade: "C6" }];
    expect(validateDataset(d, "2026-12-16").errors).toEqual([
      "unilag-nursing: UTME group 1 repeats required literature-in-english, english",
      "unilag-nursing: UTME group 1 picks 2 from only 1 subjects",
      "unilag-nursing: O'level group 1 repeats required english",
    ]);
  });

  it("warns about sources read more than 90 days ago", () => {
    expect(validateDataset(dataset(), "2027-04-01").warnings).toHaveLength(2);
  });
});

describe("subjects.json", () => {
  it("contains all 25 UTME subjects listed on the JAMB IBASS e-syllabus", () => {
    const ids = new Set(SUBJECTS.map((s) => s.id));
    expect(UTME_SUBJECT_IDS.size).toBe(25);
    expect([...UTME_SUBJECT_IDS].filter((id) => !ids.has(id))).toEqual([]);
  });

  it("maps every alias to exactly one subject", () => {
    const owner = new Map<string, string>();
    for (const s of SUBJECTS)
      for (const alias of [s.id, ...s.aliases]) {
        expect(owner.get(alias) ?? s.id, `alias "${alias}"`).toBe(s.id);
        owner.set(alias, s.id);
      }
  });
});
