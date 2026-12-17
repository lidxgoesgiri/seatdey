// Error taxonomy for every API route (PRD §8). The UI shows its own copy per code; `message` is the plain fallback.
export const ERRORS = {
  BAD_INPUT: { status: 400, message: "We couldn't read that request.", retryable: false },
  INVALID_PROFILE: { status: 400, message: "Some answers are missing or don't fit together.", retryable: false },
  TOO_LARGE: { status: 413, message: "That message is too long. Keep it under 1,000 characters.", retryable: false },
  UNKNOWN_PROGRAMME: { status: 404, message: "We don't have that course yet.", retryable: false },
  PARSE_UNUSABLE: { status: 422, message: "We couldn't find any subjects or grades in that message. Use the form instead.", retryable: false },
  RATE_LIMITED: { status: 429, message: "Too many tries in a short time. Wait a minute, or use the form.", retryable: true },
  INTERNAL: { status: 500, message: "Something went wrong on our side. Please try again.", retryable: true },
} as const;

export type ErrorCode = keyof typeof ERRORS;

export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    readonly hint?: string,
    readonly retryAfterSeconds?: number,
  ) {
    super(ERRORS[code].message);
  }
}

export function errorResponse(error: AppError, requestId: string): Response {
  const { status, message, retryable } = ERRORS[error.code];
  const headers = new Headers({ "x-request-id": requestId });
  if (error.retryAfterSeconds) headers.set("retry-after", String(error.retryAfterSeconds));
  return Response.json({ error: { code: error.code, message, hint: error.hint, retryable, requestId } }, { status, headers });
}
