# SeatDey

Check your course before JAMB registration closes.

SeatDey tells a Nigerian UTME candidate whether their UTME subjects, O'level grades and score meet the published requirements of the course they want. Every rule links to the official source it came from. When the course doesn't fit, SeatDey shows what to change and which other courses the same results fit. You can type your results in English or Pidgin, or answer five short questions. It is free and needs no sign-up.

**Live:** https://seatdey.vercel.app · **Track:** Social impact, Zura Hack: Beta Edition 2026

## The problem

UTME candidates choose a course and a subject combination when they register. If the combination or an O'level credit doesn't match what the university asks for, the application fails whatever the score. JAMB's Registrar said in December 2026 that candidates end up "ineligible for admission despite obtaining good scores" ([Tribune](https://tribuneonlineng.com/jamb-introduces-enhanced-tool-to-prevent-wrong-utme-subject-combinations/)).

Seats exist. As of November 2026, 701,805 of 1,352,297 admission places (52%) were still unfilled ([Edugist](https://edugist.org/jamb-nigerian-universities-leave-over-700000-admission-slots-unfilled-in-2026/)). Registration for UTME 2027 runs from 7 December 2026 to 17 January 2027 ([Vanguard](https://www.vanguardngr.com/2026/12/jamb-opens-portal-for-2027-utme-registration-how-to-register/)), so a candidate has to get the choice right now, usually on a phone with expensive data.

## What it does

- Checks one course against three things: the UTME combination (English plus three subjects), O'level credits (grades, one or two sittings, results still awaited) and the UTME score against both the national minimum and the university's own Post-UTME minimum.
- Answers **Fits**, **At risk**, **Does not fit** or **Can't tell**, one reason per line. Each line links to the page or PDF it came from and the date we read it.
- Lists other courses the same results fit, starting with the same course at other universities.
- Reads a message like *"I get B3 maths, C4 english, B2 biology, C5 chemistry, C6 physics. JAMB subjects na biology, chemistry, physics. I wan read Nursing for UNILAG."* and fills the form for you to confirm.
- Shares a result on WhatsApp. The answers travel in the link's fragment (the part after `#`), which browsers don't send to the server.

Try it: open the [live site](https://seatdey.vercel.app) and tap one of the examples under "Check my course".

## Coverage

71 of 77 listed courses have verified requirements, at seven universities: LASU, OAU, UI, UNIBEN, UNILAG, UNIPORT and UNN. The other six answer "Can't tell" with a link to JAMB IBASS. Current counts: [/sources](https://seatdey.vercel.app/sources) and [/api/health](https://seatdey.vercel.app/api/health).

- Requirements come from JAMB IBASS brochures and university admission notices, and each one is checked against a second source ([data/README.md](data/README.md)).
- When official sources disagree, SeatDey answers "Can't tell". When only one source confirms a rule, the best answer is "At risk" with a prompt to confirm on IBASS ([src/engine/index.ts](src/engine/index.ts)).
- ABU is not covered yet: its website was unreachable when we checked, so we could not verify its sitting and Post-UTME rules.

## How it works

```mermaid
flowchart LR
  S["Candidate on a phone"] -->|"form, or a message in English or Pidgin"| P["Next.js pages on Vercel"]
  P -->|"typed message only"| R["/api/parse: rules, or an LLM when a key is set"]
  R -->|"draft profile to confirm"| P
  D[("data/*.json: requirements with sources")] --> E["Rules engine in the browser"]
  P --> E
  E --> V["Verdict with one sourced reason per line"]
  V -->|"link with answers in its fragment"| W["WhatsApp"]
```

- **Rules engine** ([src/engine](src/engine)): deterministic TypeScript that runs in the browser. It decides every verdict; a language model only helps read free text ([ADR 0001](docs/adr/0001-engine-decides-llm-only-reads.md)).
- **Data** ([data/](data)): versioned JSON with a source and read date for each rule, validated by zod schemas in [src/contracts](src/contracts) and `npm run validate-data`. No database ([ADR 0002](docs/adr/0002-static-dataset-no-database.md)).
- **Reading messages** ([src/server/parse](src/server/parse)): a rules parser handles English and Pidgin. With `GEMINI_API_KEY` or `GROQ_API_KEY` set, the Vercel AI SDK adds Gemini or Groq. The engine still makes the decision.
- **API** ([docs/api.md](docs/api.md)): `/api/parse`, `/api/check` and `/api/health`.

## Quality

- `npm test` runs the Vitest suite: engine rules, data validation, the message parser, share links.
- `npm run test:e2e` drives the real app in Chrome on a phone-sized screen, against a production build (run `npm run build` first) or a deployed site via `E2E_BASE_URL`: a Pidgin message typed on the home page, the step-by-step form with a later "Change", and the alternatives list ([e2e/flows.e2e.ts](e2e/flows.e2e.ts)).
- `npm run eval` runs the golden admission cases and parser samples in [evals/](evals). Latest run: [evidence/eval-2026-12-17.md](evidence/eval-2026-12-17.md).
- `npm run validate-data` checks every data file against the zod schemas, flags duplicate course ids and unknown fields, and warns about sources read more than 90 days ago.

## Privacy

- No accounts. SeatDey never asks for a name, phone number or JAMB registration number.
- The step-by-step check runs in your browser, so those answers never reach the server.
- A typed message goes to `/api/parse` once and SeatDey doesn't store it. Server logs keep the route, status, timing and error code, not the message ([src/server/platform/route.ts](src/server/platform/route.ts)).

## Run it locally

```bash
npm install
cp .env.example .env.local   # optional: add GEMINI_API_KEY or GROQ_API_KEY
npm run dev
```

Then open http://localhost:3000. Checks: `npm test`, `npm run eval`, `npm run validate-data`, `npm run build`.

## Credits

- Requirements: JAMB IBASS and the admission pages of the seven universities. [/sources](https://seatdey.vercel.app/sources) lists every page and PDF with the date we read it.
- Unfilled-places figure: Edugist. Registration dates: Vanguard. Registrar quote: Tribune.
- Open-source software: Next.js, React, Tailwind CSS, Radix UI, shadcn/ui, Aceternity UI (Pointer Highlight, Card Hover Effect), Motion, Vaul, cmdk, Lucide, Sonner, Zod and the Vercel AI SDK.
- Type: Atkinson Hyperlegible Next and Mono by the Braille Institute, under the SIL Open Font License.

## Disclaimer

SeatDey is not affiliated with JAMB or any university, and a "Fits" result is not an admission offer. Post-UTME screening, catchment and quotas still apply. Confirm on [JAMB IBASS](https://ibass.jamb.gov.ng) before you register.
