# SeatDey

Find the course where a seat is waiting for you, before JAMB registration closes.

[![Live: seatdey.vercel.app](https://img.shields.io/badge/Live-seatdey.vercel.app-1f3f96?style=flat-square&logo=vercel&logoColor=white)](https://seatdey.vercel.app)
[![Demo video: 1:52 on X](https://img.shields.io/badge/Demo_video-1%3A52-18202f?style=flat-square&logo=x&logoColor=white)](https://x.com/36_bagus/status/2134689877514231873)
[![Zura Hack: Beta Edition, Social impact track](https://img.shields.io/badge/Zura_Hack%3A_Beta_Edition-Social_impact-14653a?style=flat-square)](https://www.zura.com.ng/hackathon/beta-edition)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-18202f?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![CI](https://github.com/lidxgoesgiri/seatdey/actions/workflows/ci.yml/badge.svg)](https://github.com/lidxgoesgiri/seatdey/actions/workflows/ci.yml)

[![Watch the 1:52 demo on X](docs/images/seatdey-demo.png)](https://x.com/36_bagus/status/2134689877514231873)

**TL;DR**

- **The problem:** a UTME candidate can score well and still be ineligible, because one subject, one O'level credit or one sitting doesn't match what the university asks for. JAMB's new 2027 tool checks the UTME subject combination only.
- **What it checks:** UTME subjects, O'level credits and sittings (including results still awaited) and the UTME score, against the published requirements of 71 courses at 7 universities. Then it lists other courses the same results fit. Free, no sign-up.
- **Why trust it:** Google Gemini only reads a typed message into the form, and the candidate confirms every answer. A deterministic rules engine decides. Each rule it applies links its official source with the date it was read, and 69 of 69 golden admission cases pass in CI on every push.

[Demo video](#-demo-video) · [Screens](#-on-a-phone) · [Try it](#-try-it-in-30-seconds) · [How it decides](#-how-it-decides) · [Coverage](#%EF%B8%8F-coverage) · [Evidence](#-evidence) · [Run it locally](#-run-it-locally)

## 🎥 Demo video

[Watch the 1:52 demo on X](https://x.com/36_bagus/status/2134689877514231873). An example Pidgin message for Law at UNILAG goes from typed text to a result: Gemini reads it, the candidate confirms it, the rules engine answers **Does not fit** because UNILAG needs at least C6 in Maths, and Law at UI fits the same results.

## 📱 On a phone

The live site at 390 px wide, with the Law at UNILAG example message (an example, not a real person).

| Confirm what was read | The result | Other courses that fit |
|---|---|---|
| <img src="docs/images/phone-confirm.png" width="250" alt="Check what we understood: the example message in Pidgin, then the course, UTME subjects and O'level that Google Gemini read from it, each marked From your message with a Change link"> | <img src="docs/images/phone-result.png" width="250" alt="Result for Law at UNILAG: Does not fit, one requirement not met, and what the candidate can still change: at least C6 in Mathematics"> | <img src="docs/images/phone-alternatives.png" width="250" alt="The UTME score against UNILAG's minimum of 200, then Other courses for your results: Law at the University of Ibadan fits"> |

## ⚡ Try it in 30 seconds

1. Open https://seatdey.vercel.app on a phone.
2. On the home page, tap a typed example, in English or Pidgin, or a sample candidate.
3. Look at what SeatDey read from the message, then tap **Check my course**.
4. Read the result. Each line says what was checked and, for a published rule, the official source and the date it was read; **Source** opens the official wording and a link to the page.

In all four typed examples the UTME subjects are right for the course, so a subject-combination check alone would let each one through:

| Example | Language | SeatDey's answer |
|---|---|---|
| Law at UNILAG · D7 in Maths | Pidgin | ❌ **Does not fit**: UNILAG Law needs a Mathematics credit. Law at UI fits the same results. |
| Nursing at LASU · Physics pending | English | 🟠 **At risk**: the course depends on the Physics result still to come. |
| Pharmacy at UI · scored 187 | Pidgin | ❌ **Does not fit**: UI screens only candidates with 200 or more. Pharmacy at UNIPORT fits. |
| Medicine at OAU · scored 290 | English | ✅ **Fits**: meets every published minimum. Not an admission offer. |

[src/features/check/examples.test.ts](src/features/check/examples.test.ts) pins what each message is read as and each answer.

## 😟 The problem

- **Same course, different rules.** Universities offering the same course ask for different subjects, and Tribune reported that this had left candidates "ineligible for admission despite obtaining good scores" ([Tribune](https://tribuneonlineng.com/jamb-introduces-enhanced-tool-to-prevent-wrong-utme-subject-combinations/), 10 December 2026).
- **Seats go unfilled.** For the 2026 session, universities had yet to fill 701,805 of 1,352,297 approved places, 52% ([Edugist](https://edugist.org/jamb-nigerian-universities-leave-over-700000-admission-slots-unfilled-in-2026/), November 2026). JAMB gives several reasons for the gap, among them course preferences, admission conditions and programme capacity; SeatDey doesn't claim to explain all of it.
- **Registration is open.** Registration for UTME 2027 runs from 7 December 2026 to 17 January 2027 ([Vanguard](https://www.vanguardngr.com/2026/12/jamb-opens-portal-for-2027-utme-registration-how-to-register/), [Leadership](https://leadership.ng/utme-2027-10-things-to-know-about-jambs-new-subject-combination-tool/)), so candidates choose now, usually on a phone with expensive data.

## 🕳️ What JAMB's new tool doesn't check

For UTME 2027, JAMB's registration system stops a candidate whose UTME subject combination doesn't match their chosen courses. The Registrar was clear about its limit: "the current engine addresses UTME subject combinations only", so candidates still have to check O'level requirements on IBASS themselves ([Leadership](https://leadership.ng/utme-2027-10-things-to-know-about-jambs-new-subject-combination-tool/), [Tribune](https://tribuneonlineng.com/jamb-introduces-enhanced-tool-to-prevent-wrong-utme-subject-combinations/)). It "would not automatically verify candidates' O'level qualifications" ([EduTimes Africa](https://edutimesafrica.com/2027-utme-jamb-introduces-tool-to-check-subject-combinations/)).

| What gets checked | JAMB's 2027 tool | SeatDey |
|---|---|---|
| UTME subject combination | Yes | Yes |
| O'level credits and grades | No | Yes |
| One sitting or two | No | Yes |
| Results still awaited | No | Yes |
| The university's own Post-UTME minimum | No | Yes, where one is published |

SeatDey checks what that leaves out, then finds other courses the same results fit.

## ✨ What it does

- 🧾 Checks one course against three things: the UTME combination (English plus three subjects); O'level credits, grades and sittings, including results still awaited; and the UTME score against the national minimum and the university's Post-UTME minimum.
- 🎓 Counts only the O'level credits a university accepts. At UI, a credit outside its [Senate list of matriculating subjects](https://admissions.ui.edu.ng/LIST%20OF%20MATRICULATING%20SUBJECTS.pdf), such as Marketing, doesn't count unless the course itself names it, and the result says so.
- 🗂️ Keeps two exams apart. When a typed message names WAEC and NECO, or two WAEC years, the form holds the result until each exam's grades are in their own sitting, or the candidate confirms they are one sitting.
- 🚦 Answers **Fits**, **At risk**, **Does not fit** or **Can't tell**, one reason per line. Each rule it applies links to the page or PDF it came from, with the date it was read.
- 🪑 Says what the candidate can still change, and lists other courses the same results fit, starting with the same course at other universities.
- 💬 Reads a typed message in English or Pidgin, such as *"I get C4 english, B3 maths, C5 physics, B2 chem, B3 bio for WAEC. JAMB subjects na physics, chem and bio. I score 187 for jamb. Abeg I fit read Pharmacy for UI?"*, and shows what it read for the candidate to confirm before any result.
- 📲 Shares a result on WhatsApp as a link.

## 🧠 How it decides

A model may read a typed message; published rules decide every result ([ADR 0001](docs/adr/0001-engine-decides-llm-only-reads.md)). The home page says it in one line: "AI never decides your result. Published requirements do, line by line."

```mermaid
flowchart LR
  M["Typed message<br/>English or Pidgin"] --> X["Strip phone numbers, emails,<br/>ID numbers and introduced names"]
  subgraph AI["AI reads, never decides"]
    G["Google Gemini<br/>reads it into the form"]
  end
  X --> G
  X -.->|"if Gemini fails or is slow"| B["SeatDey's rules reader<br/>(backup)"]
  G --> C["Candidate confirms<br/>every answer"]
  B --> C
  C --> E["Rules engine applies<br/>published requirements"]
  F["Step-by-step form<br/>(no AI)"] --> E
  D[("data/*.json<br/>rule, source, read date")] --> E
  E --> V["Result, one reason per line<br/>each rule links its official source"]
```

Every result is one of four: ✅ Fits · 🟠 At risk · ❌ Does not fit · ❔ Can't tell.

- **Rules engine** ([src/engine](src/engine)): deterministic TypeScript that runs in the browser and decides every result, including each alternative course.
- **Data** ([data/](data)): versioned JSON with a source, edition, quote and read date for every rule, validated by zod schemas in [src/contracts](src/contracts). No database ([ADR 0002](docs/adr/0002-static-dataset-no-database.md)).
- **Reading messages** ([src/server/parse](src/server/parse)): SeatDey's own rules reader handles English and Pidgin, including shorthand such as "maths", "physic" and "lit in eng". With `GEMINI_API_KEY` or `GROQ_API_KEY` set, Google Gemini or Groq reads the message first through the Vercel AI SDK. The model returns subjects and grades from closed lists, a score and the course name, which SeatDey matches to its own catalog; it never sees the requirements or gives a result. On the live site Google Gemini reads the message; when it is unavailable, the rules reader answers.
- **API** ([docs/api.md](docs/api.md)): `/api/parse`, `/api/check` (the same engine, as JSON) and `/api/health`.

## 🗺️ Coverage

77 courses at seven universities: LASU, OAU, UI, UNIBEN, UNILAG, UNIPORT and UNN. Rules are held for 71 of them, the number the home page shows.

| Status | Courses | What it means | Best possible answer |
|---|---:|---|---|
| Verified | 43 | Two official sources say the same thing. | Fits |
| One source | 27 | The live 2027 IBASS brochure differs from the January 2025 IBASS PDF, so only one source confirms the rule. | At risk, with a prompt to check IBASS |
| Sources disagree | 1 | IBASS lists the course twice with different rules. | Can't tell |
| Can't tell | 6 | No confirmed rule yet. | Can't tell, with a link to JAMB IBASS |
| **Total** | **77** | | |

The score is checked against the national minimum (150) and each university's Post-UTME minimum. UNN's minimum rests on one notice, so a passing score there gives At risk; no dated UNIBEN minimum could be found, so a passing score there gives At risk too. ABU is not covered: its website could not be reached to confirm its sitting and Post-UTME rules.

Live counts: [/sources](https://seatdey.vercel.app/sources) and [/api/health](https://seatdey.vercel.app/api/health). Counts per university and how every figure is sourced: [evidence/coverage-2026-12-19.md](evidence/coverage-2026-12-19.md).

## ✅ Evidence

| Check | Result | Proof |
|---|---|---|
| Every push, in GitHub Actions | lint, type check, 743 unit tests, data validation, 69 golden cases, build and the 8 end-to-end flows pass | [CI runs](https://github.com/lidxgoesgiri/seatdey/actions/workflows/ci.yml), [.github/workflows/ci.yml](.github/workflows/ci.yml) |
| Golden admission cases | 69 of 69 pass on data version `983e67da` | [evidence/eval-2026-12-20.md](evidence/eval-2026-12-20.md), `npm run eval` |
| SeatDey's own message reader, the backup when Gemini can't answer | 55 of 55 fields right | same file |
| Unit tests (Vitest) | 743 of 743 pass | `npm test` |
| End-to-end flows (Playwright on a Pixel 7 screen) | 8 of 8 pass on a production build and against the live site | [e2e/flows.e2e.ts](e2e/flows.e2e.ts), [e2e/prefs.e2e.ts](e2e/prefs.e2e.ts), `npm run test:e2e` |
| Reliability matrix | each case and the test that proves it | [evidence/reliability-2026-12-19.md](evidence/reliability-2026-12-19.md) |
| Security check of the live site | headers, limits, logs and personal data | [evidence/security-2026-12-19.md](evidence/security-2026-12-19.md) |

- **Golden cases** ([evals/](evals)) cover every result, each published score minimum at and one point under it, sittings, awaited results, single-source and conflicting rules, uncovered courses, Pidgin and shorthand.
- **Unit tests** cover the engine's rules; checks over every course in the dataset (a Fits never rests on a single source, and every alternative is the engine's own answer for that course); the message reader; API limits; the four typed examples.
- **End-to-end flows** go from a Pidgin message typed on the home page to its result, through the step-by-step form with a later change, the form after the connection drops, the alternatives list, a message naming two exams, the health endpoint, dark mode and the Pidgin switch.
- **Not measured yet:** Gemini's reading accuracy, and accuracy with real candidates.

Check it yourself:

```bash
npm run verify   # lint, type check, unit tests, data validation, golden cases, build, end-to-end
npm run eval     # golden cases and reader fields; writes evidence/eval-<date>.md
E2E_BASE_URL=https://seatdey.vercel.app npm run test:e2e   # the 8 flows against the live site
```

## 🚫 What SeatDey does not do

- It is not affiliated with JAMB or any university.
- A **Fits** is not an admission offer. Post-UTME screening, catchment and quotas still apply.
- It doesn't predict cut-off marks or Post-UTME results.
- It doesn't register you or contact JAMB.
- It doesn't store your answers, and it never asks for your name, phone number or JAMB registration number.
- A course outside its coverage gets **Can't tell**, with a link to JAMB IBASS.

## 🔒 Privacy

- No accounts. SeatDey never asks for a name, phone number or JAMB registration number.
- The step-by-step check runs in your browser, so those answers never reach the server.
- A typed message goes to `/api/parse` once and SeatDey doesn't store it. On the live site it is sent once to Google Gemini (free tier) to fill the form; without a key, SeatDey's server reads it with its own rules. Before any provider sees it, emails, phone numbers, long ID numbers and introduced names are removed; the provider's free tier may use submitted text to improve its products, so leave out personal details.
- Server logs keep the route, status, timing and error code, never the message or the IP address ([src/server/platform/route.ts](src/server/platform/route.ts)).
- A result link carries your answers after the `#`. Browsers don't send that part to the server, but it is encoded, not encrypted: anyone with the link can read your answers.

## 🛠️ Built with

| Part | Tools |
|---|---|
| App | Next.js 16 (App Router), React 19 and TypeScript, hosted on Vercel |
| Interface | Tailwind CSS 4, shadcn/ui on Radix UI, Motion, GSAP ScrollTrigger, Rough Notation |
| Rules engine | Deterministic TypeScript that runs in the browser |
| Data | Versioned JSON checked by Zod schemas, no database |
| Message reader | Google Gemini through the Vercel AI SDK (Groq also supported), with SeatDey's own rules reader as the backup |
| Tests | Vitest and Playwright |

## 🚀 Run it locally

```bash
npm install
cp .env.example .env.local   # optional: add GEMINI_API_KEY or GROQ_API_KEY
npm run dev
```

Then open http://localhost:3000. Without a key, SeatDey's own rules reader reads typed messages. `npm run verify` runs every check in order: lint, type check, unit tests, data validation, golden cases, production build and the end-to-end flows (in the Chrome installed on your machine).

## 🧭 What's next

- More universities, starting with ABU once its sitting rules and Post-UTME minimum can be confirmed.
- A "what if" on the result page: change a subject or a grade and see the result change.
- A daily automated check of the live site, with an uptime monitor.

## 🙏 Credits

- Requirements: JAMB IBASS and the admission pages of the seven universities. [/sources](https://seatdey.vercel.app/sources) lists every page and PDF with the date it was read.
- Unfilled places: Edugist. Registration dates: Vanguard. Registrar's statements: Tribune and Leadership. What JAMB's tool checks: EduTimes Africa.
- Open-source software: Next.js, React, Tailwind CSS, Radix UI, shadcn/ui, Motion, Rough Notation, Vaul, cmdk, Lucide, Sonner, Zod and the Vercel AI SDK.
- Scroll animation: GSAP with ScrollTrigger, under the GSAP Standard no-charge licence.
- Google Gemini or Groq through the Vercel AI SDK read typed messages when a key is configured.
- Type: Atkinson Hyperlegible Next and Mono by the Braille Institute, and Instrument Serif, under the SIL Open Font License.

## ⚖️ Disclaimer

SeatDey is not affiliated with JAMB or any university, and a "Fits" result is not an admission offer. Post-UTME screening, catchment and quotas still apply. Confirm on [JAMB IBASS](https://ibass.jamb.gov.ng) before you register.
