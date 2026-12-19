import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { configuredAdapters } = await import("./llm");

const env = (keys: { GEMINI_API_KEY?: string; GROQ_API_KEY?: string }): NodeJS.ProcessEnv => ({ NODE_ENV: "test", ...keys });

describe("configuredAdapters", () => {
  it("builds no AI reader without a key, so the rules reader answers alone", () => {
    expect(configuredAdapters(env({}))).toEqual([]);
    expect(configuredAdapters(env({ GEMINI_API_KEY: "", GROQ_API_KEY: "" }))).toEqual([]);
  });

  it("tries Gemini first and Groq second, each with its own time limit, only for keys that are set", () => {
    const both = configuredAdapters(env({ GEMINI_API_KEY: "test-gemini", GROQ_API_KEY: "test-groq" }));
    expect(both.map((a) => [a.name, a.timeoutMs])).toEqual([
      ["gemini", 6000],
      ["groq", 4000],
    ]);
    expect(configuredAdapters(env({ GROQ_API_KEY: "test-groq" })).map((a) => a.name)).toEqual(["groq"]);
  });
});
