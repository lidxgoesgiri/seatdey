# SeatDey API

SeatDey's checker runs in the browser, so the app works without these endpoints. They exist for free-text reading, for anyone who wants the same check as JSON, and for monitoring.

Every response carries an `x-request-id` header. Errors share one shape:

```json
{ "error": { "code": "RATE_LIMITED", "message": "Too many tries in a short time. Wait a minute, or use the form.", "retryable": true, "requestId": "…" } }
```

| Code | Status | Meaning |
|---|---|---|
| `BAD_INPUT` | 400 | The body is not JSON, or the text is empty. |
| `INVALID_PROFILE` | 400 | The profile is missing answers or contradicts itself. |
| `TOO_LARGE` | 413 | Text over 1,000 characters, or a body over 4 KB (`/api/parse`) or 8 KB (`/api/check`). |
| `UNKNOWN_PROGRAMME` | 404 | The course is not in SeatDey's coverage. |
| `PARSE_UNUSABLE` | 422 | No subject, grade, score or course could be read from the text. |
| `RATE_LIMITED` | 429 | Too many requests from one network; see `retry-after`. |
| `INTERNAL` | 500 | Unexpected failure; details stay in server logs. |

## `POST /api/parse`

Reads a message in English or Nigerian Pidgin into a draft profile for the candidate to confirm. It never decides eligibility.

Request:

```json
{ "text": "I get B3 for maths, C4 english, A1 biology. My JAMB subjects na English, Bio, Chem and Physics. I wan read Nursing for UNILAG." }
```

Response:

```json
{
  "profile": {
    "utme": { "combination": ["biology", "chemistry", "physics"], "status": "planned" },
    "olevel": { "exam": "WAEC", "grades": [{ "subject": "mathematics", "grade": "B3" }], "awaiting": [] },
    "target": { "institutionId": "unilag", "programmeId": "unilag-nursing-science" }
  },
  "unresolved": [],
  "provider": "gemini",
  "warnings": []
}
```

- Phone numbers, emails, long ID numbers and introduced names are removed before any AI provider sees the text.
- `provider` is `gemini` or `groq` (free tiers, used only when a key is configured) or `rules`, the built-in parser used when no AI answers within about 10 seconds. The live site has a Gemini key set, so it usually answers `gemini`.
- `unresolved` lists phrases that could not be read; `warnings` lists things to double-check in the form.

## `POST /api/check`

Runs the same rules engine the browser runs.

Request: `{ "profile": Profile }`, where `Profile` is the full, confirmed profile (see `src/contracts`).

Response: `{ "verdict": Verdict, "alternatives": [...], "dataVersion": "…", "asOf": "YYYY-MM-DD" }`. Every reason that applies a published rule carries the official source it rests on; a reason saying a rule couldn't be found has none. Each alternative's `outcome` is the same engine's result with that course as the target.

## `GET /api/health`

Reports the data version, coverage, sources older than 90 days, and whether the AI keys are configured. It never calls an AI provider, so it is safe for uptime checks.
