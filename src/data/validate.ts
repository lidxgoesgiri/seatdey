import { z } from "zod";
import {
  DemoProfilesFileSchema,
  FieldsFileSchema,
  InstitutionFileSchema,
  NationalFileSchema,
  type Programme,
  type Source,
} from "@/contracts";

export type RawDataset = {
  national: unknown;
  fields: unknown;
  demoProfiles: unknown;
  institutions: Record<string, unknown>; // file name without .json → parsed JSON
};
export type Report = { errors: string[]; warnings: string[] };

const STALE_DAYS = 90;

function parse<T>(schema: z.ZodType<T>, value: unknown, label: string, errors: string[]): T | undefined {
  if (value === undefined) {
    errors.push(`${label}: file missing`);
    return undefined;
  }
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  errors.push(`${label}:\n${z.prettifyError(result.error)}`);
  return undefined;
}

function collectSources(value: unknown, out: Source[] = []): Source[] {
  if (Array.isArray(value)) value.forEach((v) => collectSources(v, out));
  else if (value && typeof value === "object") {
    const o = value as Record<string, unknown>;
    if (typeof o.url === "string" && typeof o.accessed === "string" && typeof o.edition === "string") out.push(o as Source);
    Object.values(o).forEach((v) => collectSources(v, out));
  }
  return out;
}

/** Schema + cross-file checks from PRD §7.2. `today` is YYYY-MM-DD so the check stays deterministic. */
export function validateDataset(raw: RawDataset, today: string): Report {
  const errors: string[] = [];
  const warnings: string[] = [];

  parse(NationalFileSchema, raw.national, "national.json", errors);
  const fields = parse(FieldsFileSchema, raw.fields, "fields.json", errors);
  const demos = parse(DemoProfilesFileSchema, raw.demoProfiles, "demo-profiles.json", errors);

  const fieldIds = new Set(fields?.map((f) => f.id));
  const programmes = new Map<string, Programme>();
  const files = Object.entries(raw.institutions);
  if (files.length === 0) errors.push("institutions/: no institution files yet");

  for (const [file, value] of files) {
    const inst = parse(InstitutionFileSchema, value, `institutions/${file}.json`, errors);
    if (!inst) continue;
    if (inst.id !== file) errors.push(`institutions/${file}.json: id "${inst.id}" must match the file name`);
    for (const p of inst.programmes) {
      if (programmes.has(p.id)) errors.push(`duplicate programme id "${p.id}"`);
      programmes.set(p.id, { ...p, institutionId: inst.id });
      if (fields && !fieldIds.has(p.fieldId)) errors.push(`${p.id}: unknown fieldId "${p.fieldId}"`);
      // UTME is English plus three subjects; a rule needing more can never be met, so every check would say "Does not fit".
      const utme = p.requirement?.utme;
      const needed = utme ? utme.required.filter((s) => s !== "english").length + utme.oneOf.reduce((n, g) => n + g.pick, 0) : 0;
      if (needed > 3) errors.push(`${p.id}: UTME rule needs ${needed} subjects besides English, but UTME has room for 3`);
      // The engine never counts a required subject towards an "N of" group, so listing one there only shows up as a repeat on screen.
      const groups = (label: string, required: string[], oneOf: { pick: number; from: string[] }[]) =>
        oneOf.forEach((g, i) => {
          const repeats = g.from.filter((s) => required.includes(s));
          if (repeats.length) errors.push(`${p.id}: ${label} group ${i + 1} repeats required ${repeats.join(", ")}`);
          const left = new Set(g.from.filter((s) => !required.includes(s))).size;
          if (left < g.pick) errors.push(`${p.id}: ${label} group ${i + 1} picks ${g.pick} from only ${left} subjects`);
        });
      if (p.requirement) {
        groups("UTME", ["english", ...p.requirement.utme.required], p.requirement.utme.oneOf);
        groups("O'level", p.requirement.olevel.required.map((r) => r.subject), p.requirement.olevel.oneOf);
      }
    }
  }

  for (const demo of demos ?? []) {
    const p = programmes.get(demo.profile.target.programmeId);
    if (!p) {
      errors.push(`demo "${demo.id}": unknown programme "${demo.profile.target.programmeId}"`);
      continue;
    }
    const r = p.requirement;
    if (!r?.utme.source.secondCheck?.agrees || !r.olevel.source.secondCheck?.agrees)
      errors.push(`demo "${demo.id}": ${p.id} needs UTME and O'level sources with secondCheck.agrees = true`);
  }

  const staleBefore = Date.parse(today) - STALE_DAYS * 86_400_000;
  const stale = new Set(collectSources(raw).filter((s) => Date.parse(s.accessed) < staleBefore).map((s) => `${s.accessed} ${s.url}`));
  stale.forEach((s) => warnings.push(`source read more than ${STALE_DAYS} days ago: ${s}`));

  return { errors, warnings };
}
