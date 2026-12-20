// Single source of truth for SeatDey data and API shapes (PRD §7.1). Types are inferred from these schemas.
import { z } from "zod";
import subjectsFile from "../../data/subjects.json";

// The CSP has no 'unsafe-eval'. Zod's JIT probe calls `new Function`, which the browser reports as a CSP violation
// even though Zod catches the error, so validate without JIT. Our schemas are small; the speed difference is negligible.
z.config({ jitless: true });

export const SUBJECTS = subjectsFile.subjects;
export const SubjectSchema = z.enum(SUBJECTS.map((s) => s.id) as [string, ...string[]]);
export type Subject = z.infer<typeof SubjectSchema>;

// The 25 subjects on the JAMB IBASS e-syllabus (https://ibass.jamb.gov.ng/e-syllabus, read 2026-12-16).
// Every other subject in data/subjects.json is O'level only and cannot be a UTME subject.
export const UTME_SUBJECT_IDS = new Set<string>([
  "english", "mathematics", "physics", "chemistry", "biology", "agricultural-science", "economics", "government",
  "literature-in-english", "history", "geography", "commerce", "accounting", "crs", "irs", "computer-studies",
  "fine-art", "music", "french", "arabic", "hausa", "igbo", "yoruba", "home-economics", "physical-health-education",
]);

export const GRADES = ["A1", "B2", "B3", "C4", "C5", "C6", "D7", "E8", "F9"] as const;
export const GradeSchema = z.enum(GRADES);
export type Grade = z.infer<typeof GradeSchema>;

const Cycle = z.number().int().min(2022).max(2027);
const Id = z.string().regex(/^[a-z0-9-]+$/, "ids are lowercase kebab-case");

export const SourceSchema = z.object({
  url: z.url(),
  page: z.number().int().positive().optional(),
  accessed: z.iso.date(),
  quote: z
    .string()
    .min(1)
    .refine((q) => q.trim().split(/\s+/).length <= 30, "quote must be 30 words or fewer"),
  kind: z.enum(["official", "secondary"]),
  edition: z.string().min(1),
  secondCheck: z
    .object({ url: z.url(), edition: z.string().min(1), accessed: z.iso.date(), agrees: z.boolean() })
    .optional(),
});
export type Source = z.infer<typeof SourceSchema>;

const SubjectGroup = z.object({ pick: z.number().int().min(1), from: z.array(SubjectSchema).min(2) });

export const RequirementSchema = z.object({
  cycle: Cycle,
  // English is always required for UTME; listing it in `required` is allowed but not needed.
  utme: z.object({ required: z.array(SubjectSchema), oneOf: z.array(SubjectGroup), source: SourceSchema }),
  olevel: z.object({
    sittingOptions: z
      .array(z.object({ maxSittings: z.literal([1, 2]), minCredits: z.number().int().min(1).max(9) }))
      .min(1),
    required: z.array(z.object({ subject: SubjectSchema, minGrade: GradeSchema })),
    oneOf: z.array(SubjectGroup.extend({ minGrade: GradeSchema })),
    source: SourceSchema,
    sittingSource: SourceSchema.optional(), // where the sitting rule comes from when the brochure text doesn't state it
  }),
  considerations: z.array(z.object({ text: z.string().min(1), source: SourceSchema })),
  conflicts: z.array(z.object({ text: z.string().min(1), sources: z.array(SourceSchema).min(2) })),
  postUtme: z
    .object({ cycle: Cycle, minUtme: z.number().int().min(0).max(400), firstChoiceOnly: z.boolean(), source: SourceSchema })
    .nullable(),
  cutoffs: z.array(
    z.object({
      cycle: Cycle,
      scale: z.literal("aggregate"),
      list: z.enum(["merit", "catchment", "elds"]),
      value: z.number().min(0).max(100),
      formula: z.string().optional(),
      source: SourceSchema,
    }),
  ),
});
export type Requirement = z.infer<typeof RequirementSchema>;

export const ProgrammeSchema = z.object({
  id: Id,
  name: z.string().min(1),
  aliases: z.array(z.string()),
  fieldId: Id,
  requirement: RequirementSchema.nullable(), // null → Can't Tell
});

// data/institutions/<id>.json — one file per Institution, Programmes nested inside it.
export const InstitutionFileSchema = z.object({
  id: Id,
  name: z.string().min(1),
  shortName: z.string().min(1),
  aliases: z.array(z.string()),
  ibassId: z.number().int().positive().optional(),
  // The O'level subjects the institution counts toward its credits (a Senate list). Any other credit counts only for a
  // course whose own requirement names that subject. Absent: every credit counts.
  creditSubjects: z.object({ subjects: z.array(SubjectSchema).min(1), source: SourceSchema }).optional(),
  programmes: z.array(ProgrammeSchema).min(1),
});
export type InstitutionFile = z.infer<typeof InstitutionFileSchema>;
export type Programme = z.infer<typeof ProgrammeSchema> & { institutionId: string };

// data/national.json — one entry per Admission Cycle.
export const NationalFileSchema = z
  .array(
    z.object({
      cycle: Cycle,
      minUtme: z.object({ degree: z.number().int(), nursingCollege: z.number().int(), nd: z.number().int() }),
      minAge: z.string().min(1),
      source: SourceSchema,
    }),
  )
  .min(1);
export type National = z.infer<typeof NationalFileSchema>[number];

// data/fields.json
export const FieldsFileSchema = z
  .array(
    z.object({
      id: Id,
      name: z.string().min(1),
      demand: z
        .object({
          cycle: Cycle,
          quota: z.number().int().nonnegative(),
          applications: z.number().int().nonnegative(),
          admitted: z.number().int().nonnegative(),
          source: SourceSchema,
        })
        .optional(),
    }),
  )
  .min(1);
export type Field = z.infer<typeof FieldsFileSchema>[number];

export const OutcomeSchema = z.enum(["FITS", "AT_RISK", "DOES_NOT_FIT", "CANT_TELL"]);
export type Outcome = z.infer<typeof OutcomeSchema>;

export const ProfileSchema = z
  .object({
    utme: z.object({
      combination: z.tuple([SubjectSchema, SubjectSchema, SubjectSchema]), // the three besides English
      score: z.number().int().min(0).max(400).optional(),
      status: z.enum(["planned", "written"]),
    }),
    olevel: z.object({
      sittings: z
        .array(
          z.object({
            exam: z.enum(["WAEC", "NECO", "NABTEB"]),
            grades: z.array(z.object({ subject: SubjectSchema, grade: GradeSchema })),
          }),
        )
        .max(2),
      awaiting: z.array(SubjectSchema),
    }),
    target: z.object({ programmeId: Id }),
  })
  .superRefine((p, ctx) => {
    const combo = p.utme.combination;
    if (new Set(combo).size !== 3) ctx.addIssue({ code: "custom", message: "UTME subjects must be different", path: ["utme", "combination"] });
    if (combo.includes("english")) ctx.addIssue({ code: "custom", message: "English is implicit; pick 3 other subjects", path: ["utme", "combination"] });
    if (combo.some((s) => !UTME_SUBJECT_IDS.has(s))) ctx.addIssue({ code: "custom", message: "Only JAMB UTME subjects can be in the combination", path: ["utme", "combination"] });
    if (p.utme.status === "written" && p.utme.score === undefined) ctx.addIssue({ code: "custom", message: "A written UTME needs a score", path: ["utme", "score"] });
  });
export type Profile = z.infer<typeof ProfileSchema>;

// data/demo-profiles.json — synthetic profiles, only for Programmes whose sources were second-checked.
export const DemoProfilesFileSchema = z
  .array(z.object({ id: Id, label: z.string().min(1), profile: ProfileSchema, expectedOutcome: OutcomeSchema }))
  .min(1);
export type DemoProfile = z.infer<typeof DemoProfilesFileSchema>[number];

export const ReasonSchema = z.object({
  area: z.enum(["utme", "olevel", "score", "consideration", "conflict"]),
  status: z.enum(["pass", "risk", "fail", "unknown", "info"]),
  code: z.string().min(1),
  text: z.string().min(1),
  subjects: z.array(SubjectSchema).optional(), // the subjects a failed rule is about, so the UI can phrase the next step
  source: SourceSchema.optional(),
});
export type Reason = z.infer<typeof ReasonSchema>;

export const VerdictSchema = z.object({
  programmeId: Id,
  outcome: OutcomeSchema,
  reasons: z.array(ReasonSchema),
  score: z
    .object({
      minUtme: z.number().int(), // max(National Minimum, Post-UTME Minimum), UTME scale
      minIsNational: z.boolean(), // the National Minimum binds: the Post-UTME Minimum is lower or unknown
      cycle: Cycle,
      firstChoiceOnly: z.boolean(),
      lastCutoffs: z.array(
        z.object({ list: z.enum(["merit", "catchment", "elds"]), value: z.number(), cycle: Cycle, formula: z.string().optional() }),
      ),
    })
    .optional(),
});
export type Verdict = z.infer<typeof VerdictSchema>;

export const CheckResultSchema = z.object({
  verdict: VerdictSchema,
  alternatives: z.array(z.object({ programmeId: Id, outcome: OutcomeSchema, why: z.string() })),
  dataVersion: z.string().min(1),
  asOf: z.iso.date(),
});
export type CheckResult = z.infer<typeof CheckResultSchema>;

export const ShareFragmentSchema = z.object({
  v: z.literal(1),
  dataVersion: z.string().min(1),
  profile: ProfileSchema,
  demoId: z.string().optional(),
});
export type ShareFragment = z.infer<typeof ShareFragmentSchema>;
