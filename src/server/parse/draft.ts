// The shape /api/parse returns: whatever could be read from free text, for the candidate to confirm in the form.
// Isomorphic (no server-only imports) so the UI can import the type.
import { z } from "zod";
import { GradeSchema, SubjectSchema } from "@/contracts";

export const ProfileDraftSchema = z.object({
  utme: z.object({
    combination: z.array(SubjectSchema).max(3), // the subjects besides English, in the order they were mentioned
    score: z.number().int().min(0).max(400).optional(),
    status: z.enum(["planned", "written"]),
  }),
  olevel: z.object({
    exam: z.enum(["WAEC", "NECO", "NABTEB"]).optional(),
    grades: z.array(z.object({ subject: SubjectSchema, grade: GradeSchema })),
    awaiting: z.array(SubjectSchema),
  }),
  target: z.object({
    institutionId: z.string().optional(),
    programmeId: z.string().optional(),
  }),
});
export type ProfileDraft = z.infer<typeof ProfileDraftSchema>;

export const emptyDraft = (): ProfileDraft => ({
  utme: { combination: [], status: "planned" },
  olevel: { grades: [], awaiting: [] },
  target: {},
});
