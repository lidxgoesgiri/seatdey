import { describe, expect, it } from "vitest";
import { AppError } from "./errors";
import { rateLimit } from "./ratelimit";
import { readJson, withRoute } from "./route";

describe("rateLimit", () => {
  it("allows up to the limit inside the window, then reports when to retry", () => {
    const t0 = 1_000_000;
    for (let i = 0; i < 3; i++) expect(rateLimit("k1", 3, 60_000, t0 + i).ok).toBe(true);
    const blocked = rateLimit("k1", 3, 60_000, t0 + 10);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(60);
    expect(rateLimit("k1", 3, 60_000, t0 + 60_001).ok).toBe(true);
  });
});

describe("withRoute", () => {
  it("turns an AppError into the JSON error shape with a request id and retry-after", async () => {
    const route = withRoute("test", async () => {
      throw new AppError("RATE_LIMITED", undefined, 42);
    });
    const res = await route(new Request("http://x/api/test", { headers: { "x-request-id": "abc" } }));
    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toBe("42");
    expect(await res.json()).toMatchObject({ error: { code: "RATE_LIMITED", requestId: "abc", retryable: true } });
  });

  it("hides unexpected errors behind INTERNAL", async () => {
    const route = withRoute("test", async () => {
      throw new Error("secret stack detail");
    });
    const body = await (await route(new Request("http://x/api/test"))).json();
    expect(body.error.code).toBe("INTERNAL");
    expect(JSON.stringify(body)).not.toMatch(/secret/);
  });

  it("rejects bodies over the byte cap before parsing", async () => {
    const big = new Request("http://x", { method: "POST", body: "x".repeat(5000) });
    await expect(readJson(big, 4096)).rejects.toMatchObject({ code: "TOO_LARGE" });
  });
});
