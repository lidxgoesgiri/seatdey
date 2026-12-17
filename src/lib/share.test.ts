import { describe, expect, it } from "vitest";
import { profile } from "@/engine/fixtures";
import { decodeShare, encodeShare } from "./share";

describe("share fragment", () => {
  const fragment = { v: 1 as const, dataVersion: "a1b2c3d4", profile: profile({ combo: ["biology", "chemistry", "physics"], target: "testu-nursing" }) };

  it("round-trips a profile through a URL-safe fragment", () => {
    const hash = encodeShare(fragment);
    expect(hash).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(decodeShare(`#${hash}`)).toEqual(fragment);
  });

  it("rejects broken or tampered fragments instead of throwing", () => {
    expect(decodeShare("#not-base64!")).toBeNull();
    expect(decodeShare(`#${encodeShare({ ...fragment, v: 2 } as never)}`)).toBeNull();
  });
});
