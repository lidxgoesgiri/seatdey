// Route wiring against the real dataset; AI providers are mocked away so the rules-based parser answers.
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/server/parse/llm", () => ({ configuredAdapters: () => [] }));

const { POST: parse } = await import("./parse/route");
const { POST: check } = await import("./check/route");
const { GET: health } = await import("./health/route");

const post = (body: unknown, ip = "10.0.0.1") =>
  new Request("http://localhost/api", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": ip }, body: JSON.stringify(body) });

describe("/api/parse", () => {
  it("falls back to the rules-based parser and resolves a real course", async () => {
    const res = await parse(post({ text: "I get A1 maths, B3 english. My JAMB subjects na English, Physics, Chemistry and Biology. I wan read Medicine for UI." }));
    expect(res.status).toBe(200);
    expect(res.headers.get("x-request-id")).toBeTruthy();
    const body = await res.json();
    expect(body.provider).toBe("rules");
    expect(body.profile.target.programmeId).toBe("ui-medicine-and-surgery");
  });

  it("answers 400 for a body without text and 422 for unreadable text", async () => {
    expect((await parse(post({ wrong: 1 }))).status).toBe(400);
    expect((await parse(post({ text: "hello" }, "10.0.0.2"))).status).toBe(422);
  });
});

describe("/api/check", () => {
  const profile = {
    utme: { combination: ["physics", "chemistry", "biology"], status: "planned" },
    olevel: { sittings: [{ exam: "WAEC", grades: [{ subject: "english", grade: "B3" }, { subject: "mathematics", grade: "A1" }, { subject: "physics", grade: "C4" }, { subject: "chemistry", grade: "B2" }, { subject: "biology", grade: "B3" }] }], awaiting: [] },
    target: { programmeId: "ui-medicine-and-surgery" },
  };

  it("returns the engine's verdict with sources", async () => {
    const body = await (await check(post({ profile }))).json();
    expect(body.verdict.outcome).toBe("FITS");
    expect(body.verdict.reasons.every((r: { source?: unknown; status: string }) => r.status === "info" || r.source)).toBe(true);
  });

  it("rejects an invalid profile and an unknown course", async () => {
    expect((await check(post({ profile: { ...profile, utme: { combination: ["physics"], status: "planned" } } }))).status).toBe(400);
    expect((await check(post({ profile: { ...profile, target: { programmeId: "nowhere-medicine" } } }))).status).toBe(404);
  });
});

describe("/api/health", () => {
  it("reports coverage without calling an AI provider", async () => {
    const body = await (await health(new Request("http://localhost/api/health"))).json();
    expect(body.status).toBe("ok");
    expect(body.coverage.programmes).toBeGreaterThan(0);
    expect(body.llm.gemini).toMatch(/configured|missing/);
  });
});
