// Synthetic test dataset (not real institutions). Shapes follow src/contracts.
import type { Field, Grade, InstitutionFile, National, Profile, Requirement, Source } from "@/contracts";
import type { Dataset } from ".";

export const source = (secondChecked = true): Source => ({
  url: "https://ibass.jamb.gov.ng/brochure-courses?id=1",
  accessed: "2026-12-16",
  quote: "English Language, Biology, Chemistry and Physics.",
  kind: "official",
  edition: "IBASS live 2027",
  ...(secondChecked && {
    secondCheck: { url: "https://example.edu.ng/notice", edition: "notice 2026/27", accessed: "2026-12-16", agrees: true },
  }),
});

const credit = (subjects: string[]) => subjects.map((subject) => ({ subject, minGrade: "C6" as Grade }));

const health = (overrides: Partial<Requirement> = {}): Requirement => ({
  cycle: 2027,
  utme: { required: ["biology", "chemistry", "physics"], oneOf: [], source: source() },
  olevel: {
    sittingOptions: [{ maxSittings: 1, minCredits: 5 }],
    required: credit(["english", "mathematics", "biology", "chemistry", "physics"]),
    oneOf: [],
    source: source(),
  },
  considerations: [],
  conflicts: [],
  postUtme: { cycle: 2026, minUtme: 200, firstChoiceOnly: true, source: source() },
  cutoffs: [{ cycle: 2025, scale: "aggregate", list: "merit", value: 70.5, formula: "UTME 50% + O'level 20% + Post-UTME 30%", source: source() }],
  ...overrides,
});

const testu: InstitutionFile = {
  id: "testu",
  name: "Test University",
  shortName: "TESTU",
  aliases: [],
  programmes: [
    { id: "testu-nursing", name: "Nursing Science", aliases: [], fieldId: "health", requirement: health() },
    {
      id: "testu-physiology",
      name: "Physiology",
      aliases: [],
      fieldId: "health",
      requirement: health({
        utme: { required: ["biology", "chemistry"], oneOf: [{ pick: 1, from: ["physics", "mathematics"] }], source: source() },
        cutoffs: [{ cycle: 2025, scale: "aggregate", list: "merit", value: 61, source: source() }],
      }),
    },
    {
      id: "testu-law",
      name: "Law",
      aliases: [],
      fieldId: "law",
      requirement: health({
        utme: {
          required: ["literature-in-english"],
          oneOf: [{ pick: 2, from: ["government", "history", "economics", "crs", "irs"] }],
          source: source(),
        },
        olevel: {
          sittingOptions: [
            { maxSittings: 1, minCredits: 5 },
            { maxSittings: 2, minCredits: 6 },
          ],
          required: credit(["english", "literature-in-english", "mathematics"]),
          oneOf: [],
          source: source(),
        },
      }),
    },
    {
      id: "testu-unverified",
      name: "Radiography",
      aliases: [],
      fieldId: "health",
      requirement: health({ utme: { required: ["biology", "chemistry", "physics"], oneOf: [], source: source(false) } }),
    },
    { id: "testu-nodata", name: "Dentistry", aliases: [], fieldId: "health", requirement: null },
    {
      id: "testu-conflict",
      name: "Pharmacy",
      aliases: [],
      fieldId: "health",
      requirement: health({ conflicts: [{ text: "Two official sources list different UTME subjects.", sources: [source(), source()] }] }),
    },
    {
      id: "testu-special",
      name: "Medical Laboratory Science",
      aliases: [],
      fieldId: "health",
      requirement: health({
        considerations: [{ text: "Mathematics may be accepted in place of Physics at TESTU.", source: source() }],
      }),
    },
  ],
};

const otheru: InstitutionFile = {
  id: "otheru",
  name: "Other University",
  shortName: "OTHERU",
  aliases: [],
  programmes: [{ id: "otheru-nursing", name: "Nursing Science", aliases: [], fieldId: "health", requirement: health({ postUtme: null, cutoffs: [] }) }],
};

const national: National[] = [
  { cycle: 2026, minUtme: { degree: 150, nursingCollege: 150, nd: 100 }, minAge: "16 by 30 September 2026", source: source() },
];

const fields: Field[] = [
  { id: "health", name: "Medicine, Pharmacy and Health Sciences", demand: { cycle: 2025, quota: 148486, applications: 433298, admitted: 120241, source: source() } },
  { id: "law", name: "Law", demand: { cycle: 2025, quota: 10874, applications: 58033, admitted: 9724, source: source() } },
];

export const dataset: Dataset = { dataVersion: "test-1", national, fields, institutions: [testu, otheru] };

/** All five health credits at B3 in one WAEC sitting unless overridden. */
export const profile = (p: {
  combo: [string, string, string];
  target: string;
  sittings?: Record<string, Grade>[];
  awaiting?: string[];
  score?: number;
}): Profile => ({
  utme: { combination: p.combo, status: p.score === undefined ? "planned" : "written", score: p.score },
  olevel: {
    sittings: (p.sittings ?? [{ english: "B3", mathematics: "B3", biology: "B3", chemistry: "B3", physics: "B3" }]).map((grades) => ({
      exam: "WAEC",
      grades: Object.entries(grades).map(([subject, grade]) => ({ subject, grade })),
    })),
    awaiting: p.awaiting ?? [],
  },
  target: { programmeId: p.target },
});
