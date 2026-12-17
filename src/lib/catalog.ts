import { SUBJECTS } from "@/contracts";
import type { Dataset } from "@/engine";

export const subjectName = (id: string) => SUBJECTS.find((s) => s.id === id)?.name ?? id;

export function findProgramme(data: Dataset, id: string) {
  for (const institution of data.institutions) {
    const programme = institution.programmes.find((p) => p.id === id);
    if (programme) return { programme, institution, field: data.fields.find((f) => f.id === programme.fieldId) };
  }
  return undefined;
}

/** Applicants per available place in a Field, from JAMB's published figures; undefined when not published. */
export function demandPerPlace(data: Dataset, fieldId: string): { ratio: number; cycle: number } | undefined {
  const d = data.fields.find((f) => f.id === fieldId)?.demand;
  return d?.quota ? { ratio: d.applications / d.quota, cycle: d.cycle } : undefined;
}
