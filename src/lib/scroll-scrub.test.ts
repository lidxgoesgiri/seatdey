import { afterEach, describe, expect, it, vi } from "vitest";
import { clamp01, easeOutCubic, lerp, rangeProgress, savedScroll } from "./scroll-scrub";

describe("clamp01", () => {
  it("keeps values inside 0–1 and reads non-numbers as 0", () => {
    expect(clamp01(-0.2)).toBe(0);
    expect(clamp01(0.4)).toBe(0.4);
    expect(clamp01(1.7)).toBe(1);
    expect(clamp01(Number.NaN)).toBe(0);
  });
});

describe("lerp", () => {
  it("interpolates and never overshoots its ends", () => {
    expect(lerp(24, 0, 0)).toBe(24);
    expect(lerp(24, 0, 0.5)).toBe(12);
    expect(lerp(24, 0, 1)).toBe(0);
    expect(lerp(24, 0, 2)).toBe(0);
    expect(lerp(24, 0, -1)).toBe(24);
  });
});

describe("easeOutCubic", () => {
  it("starts at 0, ends at 1 and rises fast first", () => {
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
    expect(easeOutCubic(0.5)).toBe(0.875);
    expect(easeOutCubic(1.5)).toBe(1);
  });
});

describe("rangeProgress", () => {
  it("maps a slice of the scrub onto 0–1", () => {
    expect(rangeProgress(0.1, 0.25, 0.75)).toBe(0);
    expect(rangeProgress(0.5, 0.25, 0.75)).toBe(0.5);
    expect(rangeProgress(0.9, 0.25, 0.75)).toBe(1);
  });

  it("steps when the slice is empty", () => {
    expect(rangeProgress(0.49, 0.5, 0.5)).toBe(0);
    expect(rangeProgress(0.5, 0.5, 0.5)).toBe(1);
  });
});

describe("savedScroll", () => {
  // The browser globals a reload reads: how the document was opened, its address, the media query and this tab's storage.
  const open = (type: string, url: string, at: string | null, { pinnable = true, href = url } = {}) => {
    vi.spyOn(performance, "getEntriesByType").mockReturnValue([{ type, name: url } as unknown as PerformanceEntry]);
    vi.stubGlobal("location", { href });
    vi.stubGlobal("window", { matchMedia: () => ({ matches: pinnable }) });
    vi.stubGlobal("sessionStorage", { getItem: (key: string) => (key === `seatdey.scroll ${href.split("#")[0]}` ? at : null) });
  };
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("returns where a reload, or a Back that reloads, left this page", () => {
    open("reload", "https://seatdey.test/#faq", "5394");
    expect(savedScroll()).toBe(5394);
    open("back_forward", "https://seatdey.test/", "3127");
    expect(savedScroll()).toBe(3127);
  });

  it("leaves a new visit, another page, an unpinned screen and the top of the page to the browser", () => {
    open("navigate", "https://seatdey.test/", "5394");
    expect(savedScroll()).toBeUndefined();
    open("reload", "https://seatdey.test/check", "5394", { href: "https://seatdey.test/" });
    expect(savedScroll()).toBeUndefined();
    open("reload", "https://seatdey.test/", "5394", { pinnable: false });
    expect(savedScroll()).toBeUndefined();
    open("reload", "https://seatdey.test/", "0");
    expect(savedScroll()).toBeUndefined();
    open("reload", "https://seatdey.test/", null);
    expect(savedScroll()).toBeUndefined();
  });
});
