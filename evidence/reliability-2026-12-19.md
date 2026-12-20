# SeatDey reliability matrix, 19 December 2026

> **Update, 20 December 2026:** since the 20 December 02:50 WIB release the live site has a Gemini key set (`/api/health` reports `"gemini": "configured"`), so Gemini reads typed messages first and SeatDey's rules reader is the backup. Statements below that live has no AI key describe 19 December. The 55-field reading score measures the rules reader only; Gemini's reading accuracy is not measured.

What this covers: the decision engine (does each rule give the right result?) and the message reader (does a typed message become the right answers?). Every row points to the test or golden case that proves it.

- Code: branch `feat/final-polish`, based on `5109dfd`. Data version `1f9b8d08` (the same as live `/api/health`).
- Golden admission cases: **66 of 66** pass. Reader fields: **55 of 55** correct ([eval-2026-12-19.md](eval-2026-12-19.md), `npm run eval`).
- Unit suite: 271 tests in 18 files pass (`npm test`, 20 December 2026). Data validation: ok (`npm run validate-data`).
- End-to-end: five flows on a Pixel 7 screen in Chrome ([e2e/flows.e2e.ts](../e2e/flows.e2e.ts), `npm run test:e2e`). All five pass on a production build of this branch (20 December 2026), including the fifth: step by step with the connection dropped after `/check` loads, through to the result.
- One command runs all of it: `npm run verify`.

## Decision engine

| # | Case | Expected | Result | Proof |
|---|---|---|---|---|
| E1 | Right course, high score (320), wrong UTME combination | Does not fit; the score never rescues it | pass | `unilag-medicine-wrong-combination-score-320` ([evals/checks/reliability.json](../evals/checks/reliability.json)); `ui-medicine-utme-missing-physics` |
| E2 | A required O'level credit is missing or only a pass (D7) | Does not fit, naming the subject and grade | pass | `ui-law-missing-literature`, `ui-medicine-english-d7`, `unilag-computer-science-needs-further-maths`, `unilag-nursing-no-physics-olevel`; [src/engine/check.test.ts](../src/engine/check.test.ts) |
| E3 | Nursing with and without Physics in the UTME combination | Fits / Does not fit | pass | `unilag-nursing-fits`, `unilag-nursing-no-physics-utme` |
| E4 | UTME score exactly at, and one point under, each Post-UTME minimum | At the minimum it passes; one under is Does not fit | pass | UNILAG 199/200, UI 199/200, OAU 199/200, LASU 194/195, UNN 159/160, UNIPORT 159/160 ([boundaries.json](../evals/checks/boundaries.json), [reliability.json](../evals/checks/reliability.json)). UNIBEN publishes no dated minimum, so 150 gives At risk |
| E5 | Score exactly at, and one under, the national minimum (150) | 149 Does not fit; 150 clears it (At risk at UNIBEN, whose own minimum is unknown) | pass | `uniben-computer-science-149-below-national`, `uniben-computer-science-150-meets-national` |
| E6 | Credits spread over two sittings where the course allows one | Does not fit, citing the sitting rule | pass | `oau-medicine-two-sittings`, `ui-medicine-two-sittings`, `lasu-medicine-two-sittings`, `uniben-medicine-two-sittings`, `unn-medicine-two-sittings`; allowed cases `lasu-nursing-two-sittings-allowed`, `ui-law-six-credits-two-sittings` |
| E7 | An awaited result that could still complete the requirement | At risk, naming the pending subject | pass | `unilag-nursing-physics-awaiting`, demo `demo-ui-law-pending-literature`, example `nursing-lasu-physics-pending` |
| E8 | An awaited result that could not complete it | Does not fit | pass | `unilag-nursing-awaiting-cannot-complete`; check.test.ts |
| E9 | A rule confirmed by only one source never gives Fits | At risk at best | pass | [src/engine/invariants.test.ts](../src/engine/invariants.test.ts): a candidate who meets everything, run against all 71 courses with rules; `ui-economics-sources-disagree`, `unilag-law-valid-but-sources-differ`, `lasu-computer-science-sources-differ`, `unn-pharmacy-250-single-source-postutme` |
| E10 | Official sources disagree | Can't tell | pass | `oau-computer-science-with-economics-two-entries`; invariants.test.ts; check.test.ts |
| E11 | A course outside the coverage, or without a confirmed rule | Can't tell | pass | `abu-medicine-not-covered`, `ui-philosophy-no-verified-data`, `unilag-history-no-verified-data`, `uniben-accounting-no-second-source`, `uniport-doctor-of-pharmacy-empty`; `/api/check` answers 404 for an unknown course ([src/app/api/api.test.ts](../src/app/api/api.test.ts)) |
| E12 | Every alternative's result equals the engine's own result for that course | Equal | pass | invariants.test.ts: 149 candidates, 1,717 alternatives compared |
| E13 | Alternatives never include Does not fit, the course asked about, or a repeat | None | pass | invariants.test.ts |
| E14 | `/api/check` returns exactly what the engine in the browser returns | Identical JSON | pass | api.test.ts, all seven sample candidates |

## Message reader

The live site has no AI key set, so SeatDey's own rules reader reads every typed message. With `GEMINI_API_KEY` or `GROQ_API_KEY` set, Gemini or Groq reads first and the rules reader is the fallback.

| # | Case | Expected | Result | Proof |
|---|---|---|---|---|
| P1 | Messy Pidgin with no commas | Grades, UTME subjects and course read | pass | `pidgin-messy-no-commas`, `example-law-unilag-maths-d7`, `example-pharmacy-ui-score-187` ([evals/parse/samples.json](../evals/parse/samples.json)) |
| P2 | Mixed letter case and shorthand: physic, lit in eng, comp sci, maths, eng, chem, bio | Read as the right subjects | pass | `mixed-case-shorthand`, `shorthand-physic-lit-in-eng`, `comp-sci-alias`, `pidgin-shorthand-cs`; [src/server/parse/parse.test.ts](../src/server/parse/parse.test.ts) |
| P3 | A course several universities offer, with no university named | No course picked; the course step stays open | pass | `ambiguous-course-without-school`; parse.test.ts |
| P4 | A graded subject that is also a course name ("A1 maths … for UNILAG") | Not taken as the course | pass | `graded-subject-not-taken-for-course`, `course-after-grades-no-intent`; parse.test.ts |
| P5 | Empty message | 400 `BAD_INPUT` | pass | [pipeline.test.ts](../src/server/parse/pipeline.test.ts), api.test.ts |
| P6 | Nothing readable ("hello") | 422 `PARSE_UNUSABLE` | pass | pipeline.test.ts, api.test.ts |
| P7 | Over 1,000 characters, or a body over 4 KB | 413 `TOO_LARGE` | pass | api.test.ts, pipeline.test.ts, [platform.test.ts](../src/server/platform/platform.test.ts) |
| P8 | Invalid grades (B1, G7, C10, A0) | Never read as a grade | pass | `invalid-grades-not-read`; parse.test.ts |
| P9 | A name and a phone number in the message | Removed before any AI reader sees the text; a phone number is never read as a score | pass | pipeline.test.ts; parse.test.ts; `name-and-phone-not-read-as-score` |
| P10 | AI provider configured but failing or timing out | The rules reader answers (`provider: "rules"`) | pass | pipeline.test.ts; api.test.ts |
| P11 | AI provider answers with nothing usable | The rules reader answers | pass | pipeline.test.ts |
| P12 | No key set | No AI reader is built; rules only | pass | [llm.test.ts](../src/server/parse/llm.test.ts); live `/api/health` reports `gemini: missing`, `groq: missing` |
| P13 | Results from more than one sitting: two exams (WAEC and NECO, WAEC and GCE) or one board sat twice ("WAEC 2024 … WAEC 2025", "second sitting", "WAEC two times") | Flagged by whichever reader reads the message; the flow opens the O'level step to split the sittings and shows the flag on "Check what we understood". "WAEC (WASSCE)" is one exam and is not flagged | pass | parse.test.ts; pipeline.test.ts (AI reader); [src/features/check/draft.test.ts](../src/features/check/draft.test.ts) (routing) |
| P14 | The message text in server logs | Never written, nor the IP address | pass | api.test.ts |
| P15 | The four one-tap example messages | Read in full, open on "Check what we understood", give their pinned result | pass | [src/features/check/examples.test.ts](../src/features/check/examples.test.ts), samples `example-*` |
| P16 | A phone number written in groups ("0803 123 4567", "0803-123-4567", "+234 803 123 4567") | Removed before any AI reader sees the text, never read as the UTME score, and its digits are not listed back | pass | parse.test.ts (`redactPii` and the reader) |
| P17 | A bare number the reader can't place ("… jamb: maths, physics, chem. 260") | Listed under "We couldn't read"; never taken as the score, so the candidate enters it on the score step | pass | parse.test.ts |

## Abuse limits

| # | Case | Expected | Result | Proof |
|---|---|---|---|---|
| S1 | 31st message from one network within 10 minutes | 429 with `retry-after` | pass | api.test.ts |
| S2 | 121st check from one network within 10 minutes; a check body over 8 KB | 429; 413 | pass | api.test.ts |

## Fixed in this release

1. A passing UTME score at UNN gave **Fits** although UNN's Post-UTME minimum (160) rests on one official notice. A passing score at UNN now gives **At risk** with a note to confirm the minimum on UNN's admissions page, the same rule that already applied to subject requirements. Proof: invariants.test.ts, `unn-pharmacy-250-single-source-postutme`, `unn-nursing-160-meets-postutme`.
2. The message reader could take a graded O'level subject for the course when no course was named: "I get A1 maths, B3 english for UNILAG" was read as Mathematics at UNILAG. It now takes a course only from what the candidate says they want, or from parts of the message without grades; otherwise the course step stays open. Proof: P4.
3. "WAEC and GCE" results were not flagged as two sittings. They now are. Proof: P13.
4. A typed message with results from more than one sitting put every grade in one sitting, and the flag was never shown (and never raised at all for one board sat twice), so a course that needs one sitting could read **Fits**. The flow now opens the O'level step with a prompt to put each exam's grades in its own sitting and lists the flag on "Check what we understood"; an AI reader raises the same flag as the rules reader. Proof: P13.
5. A phone number written in groups ("0803 123 4567") could be read as a UTME score of 123. It never is now. Proof: P16.
6. A bare number the reader couldn't place, such as the 260 in "… jamb: maths, physics, chem. 260", was dropped without a word. The reader now lists it under "We couldn't read" and never takes it as the score. Proof: P17.

## Open limitations

- Sittings in a typed message are not split automatically, and the prompt is advice: a candidate who continues without splitting is checked as one sitting, and the result page doesn't repeat the warning.
- A course named only inside the UTME-subjects sentence, with no "I want …" phrase, is left for the candidate to pick rather than guessed from the subjects.
- Invalid grades are skipped without a note, so the candidate sees that subject missing on the confirm step rather than a message saying why.
- The rules reader matches known words. Unusual phrasing lands in "We couldn't read" or leaves a step open; it is never guessed.
- AI reading is not configured on the live site. The Gemini and Groq paths are tested with stand-in providers (failure, timeout, empty answer), not against the live models, so their reading accuracy is not measured.
- Rate limits are counted per server instance, so they are soft.
- The golden cases are written from the published rules; they are not a sample of real candidates. Accuracy with real candidates is not yet measured.
