# SeatDey

Find the course where a seat is waiting for you, before JAMB registration closes.

A UTME candidate can have a good score and still be ineligible, because a subject, an O'level credit or a sitting doesn't match what the university asks for. SeatDey checks a candidate's UTME subjects, O'level grades and score against each university's published rules, links each rule to its official source, and lists other courses the same results fit. It is free and needs no sign-up.

**Live:** https://seatdey.vercel.app · **Track:** Social impact, Zura Hack: Beta Edition 2026

## Try it in 30 seconds

1. Open https://seatdey.vercel.app on a phone.
2. On the home page, tap a typed example, in English or Pidgin, or a sample candidate.
3. Look at what SeatDey read from the message, then tap **Check my course**.
4. Read the result. Each line says what was checked and, for a published rule, the official source and the date it was read; **Source** opens the official wording and a link to the page.

In all four typed examples the UTME subjects are right for the course, so a subject-combination check alone would let each one through:

| Example | Language | SeatDey's answer |
|---|---|---|
| Law at UNILAG · D7 in Maths | Pidgin | **Does not fit**: UNILAG Law needs a Mathematics credit. Law at UI fits the same results. |
| Nursing at LASU · Physics pending | English | **At risk**: the course depends on the Physics result still to come. |
| Pharmacy at UI · scored 187 | Pidgin | **Does not fit**: UI screens only candidates with 200 or more. Pharmacy at UNIPORT fits. |
| Medicine at OAU · scored 290 | English | **Fits**: meets every published minimum. Not an admission offer. |

[src/features/check/examples.test.ts](src/features/check/examples.test.ts) pins what each message is read as and each answer.

## The problem

Universities offering the same course ask for different subjects, and Tribune reported that this had left candidates "ineligible for admission despite obtaining good scores" ([Tribune](https://tribuneonlineng.com/jamb-introduces-enhanced-tool-to-prevent-wrong-utme-subject-combinations/), 10 December 2026). Registration for UTME 2027 runs from 7 December 2026 to 17 January 2027 ([Vanguard](https://www.vanguardngr.com/2026/12/jamb-opens-portal-for-2027-utme-registration-how-to-register/)), so candidates choose now, usually on a phone with expensive data.

Seats exist. For the 2026 session, universities had yet to fill 701,805 of 1,352,297 approved places, 52% ([Edugist](https://edugist.org/jamb-nigerian-universities-leave-over-700000-admission-slots-unfilled-in-2026/), November 2026). JAMB gives several reasons for the gap, among them course preferences, admission conditions and programme capacity; SeatDey doesn't claim to explain all of it.

## What JAMB's new tool doesn't check

For UTME 2027, JAMB's registration system stops a candidate whose UTME subject combination doesn't match their chosen courses. The Registrar was clear about its limit: "the current engine addresses UTME subject combinations only", so candidates still have to check O'level requirements on IBASS themselves ([Leadership](https://leadership.ng/utme-2027-10-things-to-know-about-jambs-new-subject-combination-tool/), [Tribune](https://tribuneonlineng.com/jamb-introduces-enhanced-tool-to-prevent-wrong-utme-subject-combinations/)). It "would not automatically verify candidates' O'level qualifications" ([EduTimes Africa](https://edutimesafrica.com/2027-utme-jamb-introduces-tool-to-check-subject-combinations/)).

SeatDey checks what that leaves out: O'level credits and sittings, results still awaited, and each university's own Post-UTME minimum where one is published. Then it finds other courses the same results fit.

## What it does

- Checks one course against three things: the UTME combination (English plus three subjects); O'level credits, grades and sittings, including results still awaited; and the UTME score against the national minimum and the university's Post-UTME minimum.
- Counts only the O'level credits a university accepts. At UI, a credit outside its [Senate list of matriculating subjects](https://admissions.ui.edu.ng/LIST%20OF%20MATRICULATING%20SUBJECTS.pdf), such as Marketing, doesn't count unless the course itself names it, and the result says so.
- Keeps two exams apart. When a typed message names WAEC and NECO, or two WAEC years, the form holds the result until each exam's grades are in their own sitting, or the candidate confirms they are one sitting.
- Answers **Fits**, **At risk**, **Does not fit** or **Can't tell**, one reason per line. Each rule it applies links to the page or PDF it came from, with the date it was read.
- Says what the candidate can still change, and lists other courses the same results fit, starting with the same course at other universities.
- Reads a typed message in English or Pidgin, such as *"I get C4 english, B3 maths, C5 physics, B2 chem, B3 bio for WAEC. JAMB subjects na physics, chem and bio. I score 187 for jamb. Abeg I fit read Pharmacy for UI?"*, and shows what it read for the candidate to confirm before any result.
- Shares a result on WhatsApp as a link.

## How it decides

A model may read a typed message; published rules decide every result ([ADR 0001](docs/adr/0001-engine-decides-llm-only-reads.md)).

```mermaid
flowchart LR
  S["Candidate on a phone"] -->|"form, or a message in English or Pidgin"| P["Next.js pages on Vercel"]
  P -->|"typed message only"| R["/api/parse: SeatDey's rules reader, or Gemini or Groq when a key is set"]
  R -->|"answers to confirm"| P
  D[("data/*.json: requirements with sources")] --> E["Rules engine in the browser"]
  P -->|"confirmed answers"| E
  E --> V["Result: one sourced reason per line, and other courses that fit"]
  V -->|"link with answers in its fragment"| W["WhatsApp"]
```

- **Rules engine** ([src/engine](src/engine)): deterministic TypeScript that runs in the browser and decides every result, including each alternative course.
- **Data** ([data/](data)): versioned JSON with a source, edition, quote and read date for every rule, validated by zod schemas in [src/contracts](src/contracts). No database ([ADR 0002](docs/adr/0002-static-dataset-no-database.md)).
- **Reading messages** ([src/server/parse](src/server/parse)): SeatDey's own rules reader handles English and Pidgin, including shorthand such as "maths", "physic" and "lit in eng". With `GEMINI_API_KEY` or `GROQ_API_KEY` set, Google Gemini or Groq reads the message first through the Vercel AI SDK. The model returns subjects and grades from closed lists, a score and the course name, which SeatDey matches to its own catalog; it never sees the requirements or gives a result. On the live site Google Gemini reads the message; when it is unavailable, the rules reader answers.
- **API** ([docs/api.md](docs/api.md)): `/api/parse`, `/api/check` (the same engine, as JSON) and `/api/health`.

## Coverage

77 courses at seven universities: LASU, OAU, UI, UNIBEN, UNILAG, UNIPORT and UNN. Rules are held for 71 of them, the number the home page shows; the other 6 answer **Can't tell**.

- **43 Verified**: two official sources say the same thing. These can give **Fits**.
- **27 One source**: the live 2027 IBASS brochure differs from the January 2025 IBASS PDF, so only one source confirms the rule. The best answer is **At risk**, with a prompt to check IBASS.
- **1 Sources disagree**: IBASS lists the course twice with different rules. The answer is **Can't tell**.
- **6 Can't tell**: no confirmed rule yet. The answer is **Can't tell**, with a link to JAMB IBASS.

The score is checked against the national minimum (150) and each university's Post-UTME minimum. UNN's minimum rests on one notice, so a passing score there gives At risk; no dated UNIBEN minimum could be found, so a passing score there gives At risk too. ABU is not covered: its website could not be reached to confirm its sitting and Post-UTME rules.

Live counts: [/sources](https://seatdey.vercel.app/sources) and [/api/health](https://seatdey.vercel.app/api/health). Counts per university and how every figure is sourced: [evidence/coverage-2026-12-19.md](evidence/coverage-2026-12-19.md).

## Evidence

- **Golden cases**: 69 of 69 admission cases pass, and SeatDey's own message reader (the backup when Gemini can't answer) gets 55 of 55 fields right, on data version `983e67da`. Gemini's reading accuracy is not measured yet ([evidence/eval-2026-12-20.md](evidence/eval-2026-12-20.md), `npm run eval`). The cases cover every result, each published score minimum at and one point under it, sittings, awaited results, single-source and conflicting rules, uncovered courses, Pidgin and shorthand ([evals/](evals)).
- **Unit tests** (`npm test`, Vitest): the engine's rules; checks over every course in the dataset (a Fits never rests on a single source, and every alternative is the engine's own answer for that course); the message reader; API limits; the four typed examples.
- **End-to-end** (`npm run test:e2e`, Playwright on a Pixel 7 screen): four flows, from a Pidgin message typed on the home page to its result, the step-by-step form with a later change, the alternatives list, and the health endpoint ([e2e/flows.e2e.ts](e2e/flows.e2e.ts)).
- **Reliability matrix**: [evidence/reliability-2026-12-19.md](evidence/reliability-2026-12-19.md). **Security check** of the live site: [evidence/security-2026-12-19.md](evidence/security-2026-12-19.md).
- Accuracy with real candidates is not yet measured.

## What SeatDey does not do

- It is not affiliated with JAMB or any university.
- A **Fits** is not an admission offer. Post-UTME screening, catchment and quotas still apply.
- It doesn't predict cut-off marks or Post-UTME results.
- It doesn't register you or contact JAMB.
- It doesn't store your answers, and it never asks for your name, phone number or JAMB registration number.
- A course outside its coverage gets **Can't tell**, with a link to JAMB IBASS.

## Privacy

- No accounts. SeatDey never asks for a name, phone number or JAMB registration number.
- The step-by-step check runs in your browser, so those answers never reach the server.
- A typed message goes to `/api/parse` once and SeatDey doesn't store it. On the live site it is sent once to Google Gemini (free tier) to fill the form; without a key, SeatDey's server reads it with its own rules. Before any provider sees it, emails, phone numbers, long ID numbers and introduced names are removed; the provider's free tier may use submitted text to improve its products, so leave out personal details.
- Server logs keep the route, status, timing and error code, never the message or the IP address ([src/server/platform/route.ts](src/server/platform/route.ts)).
- A result link carries your answers after the `#`. Browsers don't send that part to the server, but it is encoded, not encrypted: anyone with the link can read your answers.

## What's next

- More universities, starting with ABU once its sitting rules and Post-UTME minimum can be confirmed.
- A "what if" on the result page: change a subject or a grade and see the result change.
- A daily automated check of the live site, with an uptime monitor.

## Run it locally

```bash
npm install
cp .env.example .env.local   # optional: add GEMINI_API_KEY or GROQ_API_KEY
npm run dev
```

Then open http://localhost:3000. `npm run verify` runs every check in order: lint, type check, unit tests, data validation, golden cases, production build and the end-to-end flows (in the Chrome installed on your machine).

## Credits

- Requirements: JAMB IBASS and the admission pages of the seven universities. [/sources](https://seatdey.vercel.app/sources) lists every page and PDF with the date it was read.
- Unfilled places: Edugist. Registration dates: Vanguard. Registrar's statements: Tribune and Leadership. What JAMB's tool checks: EduTimes Africa.
- Open-source software: Next.js, React, Tailwind CSS, Radix UI, shadcn/ui, Motion, Rough Notation, Vaul, cmdk, Lucide, Sonner, Zod and the Vercel AI SDK.
- Scroll animation: GSAP with ScrollTrigger, under the GSAP Standard no-charge licence.
- Google Gemini or Groq through the Vercel AI SDK read typed messages when a key is configured.
- Type: Atkinson Hyperlegible Next and Mono by the Braille Institute, and Instrument Serif, under the SIL Open Font License.

## Disclaimer

SeatDey is not affiliated with JAMB or any university, and a "Fits" result is not an admission offer. Post-UTME screening, catchment and quotas still apply. Confirm on [JAMB IBASS](https://ibass.jamb.gov.ng) before you register.
