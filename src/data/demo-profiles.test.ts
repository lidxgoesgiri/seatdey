import { describe, expect, it } from "vitest";
import { checkProfile } from "@/engine";
import { loadDataset } from "./load";

// The landing page labels each demo chip with an outcome; this keeps those labels true against the real data.
describe("demo profiles on the real dataset", () => {
  const data = loadDataset();

  it.each(data.demos.map((d) => [d.id, d] as const))("%s gives its expected outcome", (_, demo) => {
    expect(checkProfile(demo.profile, data, { asOf: "2026-12-16" }).verdict.outcome).toBe(demo.expectedOutcome);
  });
});
