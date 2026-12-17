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

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** When the requirement sources were read, as "16 Dec 2026" or "16–17 Dec 2026". */
export function sourcesRead(data: Dataset): string | undefined {
  const dates = data.institutions
    .flatMap((i) => i.programmes)
    .flatMap((p) => (p.requirement ? [p.requirement.utme.source, p.requirement.olevel.source, p.requirement.postUtme?.source] : []))
    .flatMap((s) => (s ? [s.accessed] : []))
    .sort();
  if (!dates.length) return undefined;
  const [first, last] = [new Date(dates[0]), new Date(dates[dates.length - 1])];
  if (dates[0] === dates[dates.length - 1]) return day.format(first);
  const sameMonth = dates[0].slice(0, 7) === dates[dates.length - 1].slice(0, 7);
  return sameMonth ? `${first.getUTCDate()}–${day.format(last)}` : `${day.format(first)} – ${day.format(last)}`;
}

/** Applicants per available place in a Field, from JAMB's published figures; undefined when not published. */
export function demandPerPlace(data: Dataset, fieldId: string): { ratio: number; cycle: number } | undefined {
  const d = data.fields.find((f) => f.id === fieldId)?.demand;
  return d?.quota ? { ratio: d.applications / d.quota, cycle: d.cycle } : undefined;
}
