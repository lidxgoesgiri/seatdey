// Uptime check: data version, coverage, stale sources, AI key presence. Never calls an AI provider.
import { loadDataset } from "@/data/load";
import { withRoute } from "@/server/platform/route";

const DAY = 86_400_000;

function accessedDates(value: unknown, out: string[] = []): string[] {
  if (Array.isArray(value)) value.forEach((v) => accessedDates(v, out));
  else if (value && typeof value === "object")
    for (const [key, v] of Object.entries(value)) {
      if (key === "accessed" && typeof v === "string") out.push(v);
      else accessedDates(v, out);
    }
  return out;
}

export const GET = withRoute("health", async () => {
  const data = loadDataset();
  const programmes = data.institutions.flatMap((i) => i.programmes);
  const now = Date.now();
  const staleSources = accessedDates([data.national, data.fields, data.institutions]).filter((d) => now - Date.parse(d) > 90 * DAY).length;
  return Response.json({
    status: "ok",
    dataVersion: data.dataVersion,
    coverage: {
      institutions: data.institutions.length,
      programmes: programmes.length,
      cantTell: programmes.filter((p) => p.requirement === null).length,
    },
    staleSources,
    llm: {
      gemini: process.env.GEMINI_API_KEY ? "configured" : "missing",
      groq: process.env.GROQ_API_KEY ? "configured" : "missing",
    },
    // A CLI deploy from a git worktree carries no SHA (empty string), so the deploy passes SEATDEY_BUILD instead.
    build: (process.env.VERCEL_GIT_COMMIT_SHA || process.env.SEATDEY_BUILD || "local").slice(0, 7),
  });
});
