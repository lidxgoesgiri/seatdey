// Route wiring against the real dataset; AI providers are mocked away so the rules-based parser answers.
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadDataset } from "@/data/load";
import { checkProfile } from "@/engine";
import type { Adapter } from "@/server/parse/reading";
import { LIMITS } from "@/server/platform/ratelimit";

vi.mock("server-only", () => ({}));
const llm = vi.hoisted(() => ({ adapters: [] as Adapter[] }));
vi.mock("@/server/parse/llm", () => ({ configuredAdapters: () => llm.adapters }));

const { POST: parse } = await import("./parse/route");
const { POST: check } = await import("./check/route");
const { GET: health } = await import("./health/route");

const post = (body: unknown, ip = "10.0.0.1") =>
  new Request("http://localhost/api", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": ip }, body: JSON.stringify(body) });

// A configured provider that is down, and one that never answers.
const failing: Adapter = { name: "gemini", timeoutMs: 50, read: () => Promise.reject(new Error("429 from provider")) };
const hanging: Adapter = { name: "groq", timeoutMs: 50, read: (_, signal) => new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason))) };

afterEach(() => {
  llm.adapters = [];
  vi.restoreAllMocks();
});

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

  it("answers with the rules reader when a configured provider fails or times out", async () => {
    llm.adapters = [failing, hanging];
    const body = await (await parse(post({ text: "A1 maths, B2 english. I wan read Nursing for UNILAG" }, "10.0.0.3"))).json();
    expect(body.provider).toBe("rules");
    expect(body.profile.target.programmeId).toBe("unilag-nursing-science");
  });

  it("never writes the message to the logs, even when a provider fails or nothing can be read", async () => {
    const lines: string[] = [];
    for (const level of ["log", "info", "warn", "error"] as const)
      vi.spyOn(console, level).mockImplementation((...args: unknown[]) => void lines.push(args.map(String).join(" ")));
    llm.adapters = [failing];
    await parse(post({ text: "Zebraquokka here. I get A1 maths, B3 english. I wan read Medicine for UI." }, "10.0.0.4"));
    await parse(post({ text: "zebraquokka" }, "10.0.0.4"));
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.join("\n")).not.toMatch(/zebraquokka|maths|medicine|10\.0\.0\.4/i);
  });

  it("answers 400 for empty text, and 413 for text over 1,000 characters or a body over 4 KB", async () => {
    expect((await parse(post({ text: "   " }, "10.0.0.5"))).status).toBe(400);
    expect((await parse(post({ text: "a".repeat(1001) }, "10.0.0.5"))).status).toBe(413);
    expect((await parse(post({ text: "a".repeat(5000) }, "10.0.0.5"))).status).toBe(413);
  });

  it(`allows ${LIMITS.parse.limit} messages per network in ten minutes, then answers 429 with retry-after`, async () => {
    for (let i = 0; i < LIMITS.parse.limit; i++) expect((await parse(post({ text: "A1 maths" }, "10.0.0.6"))).status).toBe(200);
    const blocked = await parse(post({ text: "A1 maths" }, "10.0.0.6"));
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get("retry-after"))).toBeGreaterThan(0);
    expect((await parse(post({ text: "A1 maths" }, "10.0.0.7"))).status).toBe(200);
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

  it("returns exactly what the engine in the browser returns", async () => {
    const data = loadDataset();
    for (const demo of data.demos) {
      const body = await (await check(post({ profile: demo.profile }, "10.0.1.1"))).json();
      expect(body).toEqual(checkProfile(demo.profile, data, { asOf: body.asOf }));
    }
  });

  it(`answers 413 for a body over 8 KB, and 429 after ${LIMITS.check.limit} checks per network in ten minutes`, async () => {
    expect((await check(post({ profile, note: "x".repeat(9000) }, "10.0.1.2"))).status).toBe(413);
    for (let i = 0; i < LIMITS.check.limit; i++) expect((await check(post({ profile }, "10.0.1.3"))).status).toBe(200);
    expect((await check(post({ profile }, "10.0.1.3"))).status).toBe(429);
  });
});

describe("/api/health", () => {
  it("reports coverage without calling an AI provider", async () => {
    const body = await (await health(new Request("http://localhost/api/health"))).json();
    expect(body.status).toBe("ok");
    expect(body.coverage.programmes).toBeGreaterThan(0);
    expect(body.llm.gemini).toMatch(/configured|missing/);
  });

  it("keeps the same fields and counts the dataset it ships", async () => {
    const body = await (await health(new Request("http://localhost/api/health"))).json();
    const data = loadDataset();
    const programmes = data.institutions.flatMap((i) => i.programmes);
    expect(Object.keys(body)).toEqual(["status", "dataVersion", "coverage", "staleSources", "llm", "build"]);
    expect(body).toMatchObject({
      dataVersion: data.dataVersion,
      coverage: { institutions: data.institutions.length, programmes: programmes.length, cantTell: programmes.filter((p) => !p.requirement).length },
    });
  });
});
