# SeatDey data

Every rule SeatDey checks lives in this folder as plain JSON, so anyone can read it, audit it, and see where it came from. Nothing here is guessed: a course with no verified rule gets the verdict **Can't tell** and a link to JAMB IBASS.

## Files

| File | What it holds |
|---|---|
| `subjects.json` | Canonical subject ids, display names and the spellings people actually type ("maths", "govt", "lit"), plus the WAEC/NECO grade scale (A1–C6 credit, D7–E8 pass, F9 fail). |
| `national.json` | JAMB's national minimum UTME scores for the last admission cycle (2026: degree 150, Colleges of Nursing 150, ND 100). |
| `fields.json` | JAMB faculty groups with 2025 quota, applications and admissions, used to rank alternative courses by competition. |
| `institutions/<id>.json` | One file per institution: its courses, each course's UTME subjects, O'level requirements, sittings, special considerations, the Post-UTME minimum and last cycle's official cut-offs. |
| `demo-profiles.json` | Made-up candidates used for the one-tap demo. They are labelled "Demo" in the app. |

## Where the rules come from

| Data | Primary source | Second check |
|---|---|---|
| UTME subjects, O'level requirements, special considerations | [JAMB IBASS](https://ibass.jamb.gov.ng), the live brochure (2027 edition; institutions had to update it by 27 Nov 2026) | IBASS faculty brochure PDFs (January 2025 edition) |
| Sittings | The IBASS O'level text when it states them; otherwise the institution's own Post-UTME notice, admission policy or regulations | A 2025 IBASS PDF item that names the institution, where one exists |
| Post-UTME minimum | The institution's own Post-UTME notice for the 2026 cycle | The previous year's notice, or another notice of the same cycle (none for UNN) |
| Cut-offs | The institution's official 2025/26 cut-off list | None exists; blogs are never used |
| National minimum | JAMB 2026 Bi-Annual Report, 2026 Policy Meeting, item 15 | None recorded |
| Competition per faculty | JAMB 2025 Annual Report, section 2.18 | None recorded |

Each rule carries its source link, the page, the edition, the date it was read, and a short verbatim quote (30 words or fewer).

## Coverage (read 16–18 December 2026)

The status names are the ones the app shows on each result and on `/sources`.

| Institution | Courses | Verified (both sources agree) | One source (live IBASS differs from the 2025 PDF) | Sources disagree | Can't tell (no confirmed rule) | Post-UTME minimum |
|---|---|---|---|---|---|---|
| University of Lagos (UNILAG) | 22 | 14 | 6 | 0 | 2 | 200, first choice |
| University of Ibadan (UI) | 22 | 10 | 10 | 0 | 2 | 200 |
| Obafemi Awolowo University (OAU) | 7 | 4 | 2 | 1 | 0 | 200, first choice |
| University of Nigeria, Nsukka (UNN) | 6 | 4 | 2 | 0 | 0 | 160, first choice (one source) |
| University of Benin (UNIBEN) | 7 | 5 | 1 | 0 | 1 | not found (national minimum used) |
| Lagos State University (LASU) | 6 | 3 | 3 | 0 | 0 | 195, first choice |
| University of Port Harcourt (UNIPORT) | 7 | 3 | 3 | 0 | 1 | 160, first choice |
| **Total** | **77** | **43** | **27** | **1** | **6** | |

UNILAG and UI cover 22 courses each. The other five cover six core courses where the institution offers them: Medicine and Surgery, Nursing, Law, Computer Science, Accounting and Pharmacy.

When the live brochure and the 2025 PDF differ, the live brochure is used and a fit is shown as **At risk** with a note to verify. The same applies to a Post-UTME minimum that only one source confirms (UNN): a passing score there gives **At risk**. One-tap demos only use courses where both sources agree. Cut-offs: UNILAG merit list and UI merit, catchment and ELDS lists for 2025/26; no official list was found for the other five, and the app says so. Counts and sources in detail: [evidence/coverage-2026-12-19.md](../evidence/coverage-2026-12-19.md).

Notes per institution:

- **OAU**: IBASS lists Computer Science with Economics twice with different rules. SeatDey checks what both entries require and answers **Can't tell** when that is all a candidate meets. Medicine and Surgery needs one sitting (two official College of Health Sciences handbooks, 2019–2024 and 2019–2020). Nursing allows two (the official 2019–2024 handbook; a 2018 copy on a student association site says one). Other courses use the university-wide rule of at most two sittings (Postgraduate College publication, 2026/27).
- **UNN**: the sitting rule comes from an undated faculty page on unn.edu.ng that states it for all courses. Medicine and Surgery needs one sitting (2025 IBASS PDF).
- **UNIBEN**: no dated Post-UTME notice could be read. The admission policy page states 200 but carries no date or session, so no UNIBEN minimum is claimed. Accounting is not in the 2025 PDF.
- **UNIPORT**: the minimum rose from 150 (2025/26) to 160 (2026/27). Doctor of Pharmacy has empty requirement cells in IBASS.
- **ABU (Ahmadu Bello University)** is not included yet: abu.edu.ng could not be reached to confirm its sitting rules and Post-UTME minimum.

## Rules we follow

1. **Two sources, or a capped answer.** A course's rules are entered when two official sources agree, or when the live IBASS brochure is newer than the PDF and the difference is recorded; a rule only one source confirms never gives "Fits", only "At risk". With no confirmed rule, the course stays in the file with `requirement: null` and the app answers "Can't tell".
2. **Live beats old.** When the live IBASS brochure and the 2025 PDF differ, the live brochure wins.
3. **Two scales, never mixed.** The national minimum and Post-UTME minimum are UTME scores (0–400) and are checked. Institutional cut-offs are aggregates (0–100) that include the Post-UTME mark, so SeatDey only shows them for information.
4. **No scraping.** Rules are read from the public IBASS pages one course at a time.
5. **One course, two listings.** When IBASS lists a course twice with different rules, only what both listings require is checked, and the difference is recorded as a conflict.
6. **First choice only when stated.** A Post-UTME minimum is marked first-choice-only only when the notice says so. An undated policy page is not treated as a Post-UTME notice.
7. **Open phrases become fixed lists.** "Any other Science subject" and similar phrases are checked against these lists:

| Phrase | Subjects |
|---|---|
| Science | Chemistry, Biology, Agricultural Science, Further Mathematics, Geography, Computer Studies |
| Arts or Social Science | Literature in English, Government, History, CRS, IRS, Geography, Economics, Commerce, Accounting, French, Arabic, Hausa, Igbo, Yoruba, Fine Art, Music |
| Arts (other than Literature) | History, CRS, IRS, French, Arabic, Hausa, Igbo, Yoruba, Fine Art, Music |
| Social Science | Government, Geography, Commerce, Accounting |
| Commercial | Accounting, Commerce, Economics, Book-keeping, Office Practice, Marketing |
| Mathematics or Science | Mathematics, Physics, Chemistry, Biology, Agricultural Science, Further Mathematics, Computer Studies |

## Found a wrong rule?

Open an issue with the course, the institution and a link to the official source. Corrections are applied with the new source and date.
