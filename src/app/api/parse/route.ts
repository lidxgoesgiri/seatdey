// Reads free text (English or Pidgin) into a draft profile. Never decides eligibility (ADR 0001). See docs/api.md.
import { z } from "zod";
import { loadDataset } from "@/data/load";
import { parseProfile } from "@/server/parse";
import { configuredAdapters } from "@/server/parse/llm";
import { AppError } from "@/server/platform/errors";
import { clientKey, LIMITS, rateLimit } from "@/server/platform/ratelimit";
import { readJson, withRoute } from "@/server/platform/route";

export const maxDuration = 15;

const Body = z.object({ text: z.string(), locale: z.enum(["pcm", "en"]).optional() });

export const POST = withRoute("parse", async (request) => {
  const body = Body.safeParse(await readJson(request, 4096));
  if (!body.success) throw new AppError("BAD_INPUT", 'Send JSON like { "text": "I get B3 for maths…" }.');
  const limit = rateLimit(`parse:${clientKey(request)}`, LIMITS.parse.limit, LIMITS.parse.windowMs);
  if (!limit.ok) throw new AppError("RATE_LIMITED", undefined, limit.retryAfterSeconds);
  const result = await parseProfile(body.data.text, { adapters: configuredAdapters(), institutions: loadDataset().institutions });
  return Response.json(result);
});
