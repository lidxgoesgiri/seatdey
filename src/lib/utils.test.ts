import { describe, expect, it } from "vitest";
import { cn } from "./utils";

describe("cn", () => {
  it("keeps theme type utilities next to text colours", () => {
    expect(cn("text-title text-fits")).toBe("text-title text-fits");
    expect(cn("text-lead text-muted-foreground")).toBe("text-lead text-muted-foreground");
  });

  it("lets a later utility of the same group win", () => {
    expect(cn("text-subheading", "text-title")).toBe("text-title");
    expect(cn("rounded-2xl", "rounded-card")).toBe("rounded-card");
    expect(cn("shadow-sm", "shadow-popover")).toBe("shadow-popover");
    expect(cn("ease-move", "ease-standard")).toBe("ease-standard");
  });
});
