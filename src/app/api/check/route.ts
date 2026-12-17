// Same rules engine the browser runs, as JSON. See docs/api.md.
import { z } from "zod";
import { ProfileSchema } from "@/contracts";
import { loadDataset } from "@/data/load";
import { checkProfile } from "@/engine";
import { AppError } from "@/server/platform/errors";
import { clientKey, LIMITS, rateLimit } from "@/server/platform/ratelimit";
import { readJson, withRoute } from "@/server/platform/route";

const Body = z.object({ profile: ProfileSchema });

export const POST = withRoute("check", async (request) => {
  const body = Body.safeParse(await readJson(request, 8192));
  if (!body.success) throw new AppError("INVALID_PROFILE", body.error.issues[0]?.message);
  const limit = rateLimit(`check:${clientKey(request)}`, LIMITS.check.limit, LIMITS.check.windowMs);
  if (!limit.ok) throw new AppError("RATE_LIMITED", undefined, limit.retryAfterSeconds);
  const data = loadDataset();
  const programmeId = body.data.profile.target.programmeId;
  if (!data.institutions.some((i) => i.programmes.some((p) => p.id === programmeId))) throw new AppError("UNKNOWN_PROGRAMME");
  return Response.json(checkProfile(body.data.profile, data, { asOf: new Date().toISOString().slice(0, 10) }));
});
