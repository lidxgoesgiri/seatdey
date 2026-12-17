// In-memory sliding window per key (PRD §10.3).
// shortcut: per warm instance only, so limits leak across instances; fine for demo traffic, swap for a shared store if real users arrive.
const windows = new Map<string, number[]>();

export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): { ok: boolean; retryAfterSeconds: number } {
  const recent = (windows.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    windows.set(key, recent);
    return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((recent[0] + windowMs - now) / 1000)) };
  }
  recent.push(now);
  windows.set(key, recent);
  if (windows.size > 5000) for (const [k, ts] of windows) if (!ts.some((t) => now - t < windowMs)) windows.delete(k);
  return { ok: true, retryAfterSeconds: 0 };
}

// Mobile carriers in Nigeria put many users behind one IP (CGNAT), so limits are loose (PRD §10.3).
export const LIMITS = { parse: { limit: 30, windowMs: 10 * 60_000 }, check: { limit: 120, windowMs: 10 * 60_000 } } as const;

export function clientKey(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}
