import { createElement, Fragment, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DICTIONARIES, formatTemplate } from "@/i18n";
import { fillTemplate } from "./template";

const html = (template: string, vars: Record<string, ReactNode>) => renderToStaticMarkup(createElement(Fragment, null, fillTemplate(template, vars)));

describe("fillTemplate", () => {
  it("puts text and elements where the template says, and leaves a placeholder it has no value for", () => {
    expect(html("{n} of {total} courses", { n: createElement("b", null, 43), total: 71 })).toBe("<b>43</b> of 71 courses");
    expect(html("read {date}.", {})).toBe("read {date}.");
  });
});

describe("the /sources method sentence", () => {
  const { en, pcm } = DICTIONARIES;
  const vars = { verified: 43, total: 71, oneSource: 27, oneSourceLabel: en.common.status.oneSource, disagree: 1 };

  it("reads exactly as before in English, with has/have following the count", () => {
    expect(formatTemplate(en.sources.method(1), vars)).toBe(
      "Every requirement comes from an official publication (JAMB IBASS or the institution). Where a second official source exists we compare the two: 43 of 71 courses are “Verified” by both, 27 rest on “One source”, and 1 has “Sources disagree”.",
    );
    expect(en.sources.method(2)).toContain("{disagree} have “Sources disagree”");
  });

  // The i18n test skips functions, so the plural template is checked here.
  it.each([0, 1, 2])("keeps every placeholder in Pidgin (%i disagree)", (n) => {
    const names = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
    expect(names(pcm.sources.method(n))).toEqual(names(en.sources.method(n)));
  });
});
