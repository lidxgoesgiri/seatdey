// What an AI adapter returns, kept free of provider imports so tests can use a fake adapter.
import { z } from "zod";
import { GradeSchema, SubjectSchema } from "@/contracts";

// Closed enums keep the model from inventing subjects or grades.
export const ModelReadingSchema = z.object({
  olevelGrades: z.array(z.object({ subject: SubjectSchema, grade: GradeSchema })),
  awaitingSubjects: z.array(SubjectSchema),
  utmeSubjects: z.array(SubjectSchema),
  utmeScore: z.number().int().min(0).max(400).nullable(),
  exam: z.enum(["WAEC", "NECO", "NABTEB"]).nullable(),
  institutionName: z.string().max(80).nullable(),
  courseName: z.string().max(80).nullable(),
});
export type ModelReading = z.infer<typeof ModelReadingSchema>;

export type Adapter = {
  name: "gemini" | "groq" | "fake";
  timeoutMs: number;
  read(text: string, signal: AbortSignal): Promise<ModelReading>;
};
