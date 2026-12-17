// Wraps every API route: request id, JSON errors, one structured log line. Logs never carry text, profiles, names or IPs.
import { AppError, errorResponse } from "./errors";

type Handler = (request: Request, requestId: string) => Promise<Response>;

export function withRoute(route: string, handler: Handler) {
  return async (request: Request): Promise<Response> => {
    const started = Date.now();
    const requestId = request.headers.get("x-request-id")?.slice(0, 64) || crypto.randomUUID();
    let response: Response;
    let code: string | undefined;
    try {
      response = await handler(request, requestId);
      response.headers.set("x-request-id", requestId);
    } catch (error) {
      const appError = error instanceof AppError ? error : new AppError("INTERNAL");
      if (!(error instanceof AppError)) console.error(JSON.stringify({ route, requestId, error: String(error).slice(0, 300) }));
      code = appError.code;
      response = errorResponse(appError, requestId);
    }
    console.log(JSON.stringify({ route, requestId, status: response.status, code, latencyMs: Date.now() - started }));
    return response;
  };
}

/** Reads a JSON body with a byte cap, so an oversized request fails before parsing. */
export async function readJson(request: Request, maxBytes: number): Promise<unknown> {
  const raw = await request.text();
  if (new TextEncoder().encode(raw).length > maxBytes) throw new AppError("TOO_LARGE");
  try {
    return JSON.parse(raw);
  } catch {
    throw new AppError("BAD_INPUT", "The body must be JSON.");
  }
}
