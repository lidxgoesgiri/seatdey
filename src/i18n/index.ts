import { check as enCheck } from "./en/check";
import { common as enCommon } from "./en/common";
import { landing as enLanding } from "./en/landing";
import { result as enResult } from "./en/result";
import { sources as enSources } from "./en/sources";
import { check as pcmCheck } from "./pcm/check";
import { common as pcmCommon } from "./pcm/common";
import { landing as pcmLanding } from "./pcm/landing";
import { result as pcmResult } from "./pcm/result";
import { sources as pcmSources } from "./pcm/sources";

/** English, or Nigerian Pidgin (ISO 639-3 `pcm`, also the value of `<html lang>`). */
export type Locale = "en" | "pcm";

const en = { common: enCommon, landing: enLanding, check: enCheck, result: enResult, sources: enSources };

export type Dictionary = typeof en;

export const DICTIONARIES: Record<Locale, Dictionary> = {
  en,
  pcm: { common: pcmCommon, landing: pcmLanding, check: pcmCheck, result: pcmResult, sources: pcmSources },
};

/** Fills `{name}` placeholders. A value that wasn't passed leaves its placeholder in place, so the gap shows instead of vanishing. */
export function formatTemplate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => (vars[name] === undefined ? placeholder : String(vars[name])));
}
