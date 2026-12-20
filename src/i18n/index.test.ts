import { describe, expect, it } from "vitest";
import { loadDataset } from "@/data/load";
import { splitTemplate } from "@/features/result/copy";
import { DICTIONARIES, formatTemplate, type Dictionary } from "@/i18n";

describe("formatTemplate", () => {
  it("fills every placeholder, numbers included", () => {
    expect(formatTemplate("{verified} of {total} courses", { verified: 43, total: 71 })).toBe("43 of 71 courses");
    expect(formatTemplate("data {version}", { version: "0" })).toBe("data 0");
  });

  it("leaves a placeholder it has no value for", () => {
    expect(formatTemplate("read {date}.", {})).toBe("read {date}.");
  });
});

// tsc already enforces the same keys; this catches a blank translation and a placeholder dropped in Pidgin.
describe("Pidgin dictionary", () => {
  const strings = (value: unknown, path = ""): [string, string][] =>
    typeof value === "string"
      ? [[path, value]]
      : Object.entries(value as object).flatMap(([key, inner]) => strings(inner, path ? `${path}.${key}` : key));
  const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
  const pcm = new Map(strings(DICTIONARIES.pcm));

  it.each(strings(DICTIONARIES.en))("%s keeps its placeholders", (path, english) => {
    expect(pcm.get(path)?.trim()).toBeTruthy();
    expect(placeholders(pcm.get(path) ?? "")).toEqual(placeholders(english));
  });

  it("names every sample candidate on the landing page", () => {
    for (const demo of loadDataset().demos) expect(DICTIONARIES.pcm.landing.samples.labels[demo.id]?.trim()).toBeTruthy();
  });
});

// The check flow styles one value inside these sentences (steps.tsx); the others must be filled whatever the word order.
describe("sentences split around a styled value", () => {
  const templates = (c: Dictionary["check"]) =>
    [
      [c.course.atLeast, { cycle: 2026 }, "score"],
      [c.course.atLeastFirstChoice, { cycle: 2026 }, "score"],
      [c.subjects.missing, { date: "17 Jan 2027" }, "subjects"],
      [c.olevel.credits, { need: 5 }, "credits"],
      [c.olevel.creditsOneSitting, { need: 5 }, "credits"],
    ] as const;

  it.each(["en", "pcm"] as const)("leaves no placeholder in %s", (locale) => {
    for (const [template, vars, slot] of templates(DICTIONARIES[locale].check)) {
      expect(template).toContain(`{${slot}}`);
      expect(splitTemplate(template, vars, slot).join("")).not.toContain("{");
    }
  });

  it("fills a placeholder that comes before the styled value", () => {
    expect(splitTemplate("Na {need} credits dem need; you get {credits}", { need: 5 }, "credits")).toEqual(["Na 5 credits dem need; you get ", ""]);
  });
});
