// Landing page strings. English is the default locale and e2e reads it, so these match the pre-i18n copy word for word.
// A { before, marked, after? } split is one sentence whose `marked` words get a rough mark; each locale owns its whole split.
export const landing = {
  countdown: {
    closes: "UTME 2027 registration closes 17 Jan 2027",
    daysLeft: "{days} days left",
    lastDay: "last day",
  },
  hero: {
    title: { before: "Find the course where a ", marked: "seat", after: " is waiting for you." },
    lead: "Check your UTME subjects, O'level grades and score against published requirements. Free, no sign-up.",
    cta: "Check my course",
    coverage: "{courses} courses · {universities} universities · official sources read {date}.",
    coverageUndated: "{courses} courses · {universities} universities · official sources.",
    seeSources: "See them",
    independent: "Not affiliated with JAMB or any university. Meeting the minimums is not an admission offer.",
    ai: { before: "AI ", marked: "never", after: " decides your result. Published requirements do, line by line." },
  },
  pidgin: {
    title: "Just type it",
    languages: { before: "English or ", marked: "Pidgin" },
    label: "Write your grades and course the way you'd text a friend. We fill the form, you check it.",
    examples: "Tap an example message:",
    tryExample: "Try the example",
    readMessage: "Read my message",
    privacy: "Leave out your name and phone number. We read the message once and don't store it.",
  },
  samples: {
    title: "Sample candidates, not real people:",
    named: "Example: {name}, {label}. Result: {outcome}",
    unnamed: "Example: {label}. Result: {outcome}",
    // Card text by demo id; English shows each demo's own label (data/demo-profiles.json).
    labels: {} as Record<string, string>,
  },
  seats: {
    title: { before: "Seats are waiting, just not always where ", marked: "everyone", after: " applies." },
    body: "Each filled seat here is a taken place; the green one could be yours.",
    source: "Source: Edugist",
    caption:
      "2026 admission session, nationwide: as of November 2026, 701,805 of 1,352,297 admission places (52%) were still unfilled.",
  },
  jamb: {
    title: "What JAMB’s new check doesn’t cover",
    body: {
      before: "For UTME 2027, JAMB’s registration tool stops wrong subject combinations. It doesn’t check your ",
      marked: "O’level",
      after:
        " results. SeatDey also checks your O’level credits and sittings, results you’re still awaiting, and each university’s Post-UTME minimum where one is published, then finds other courses your results fit.",
    },
    sourceEduTimes: "Source: EduTimes Africa",
    sourceTribune: "Tribune",
  },
  how: {
    title: "How it works",
    steps: [
      {
        title: { before: "Tell us your ", marked: "course", after: " and UTME subjects" },
        body: "Pick the course first, so every next step shows what it needs.",
      },
      {
        title: { before: "Add your ", marked: "O'level grades" },
        body: "WAEC, NECO or NABTEB, one or two sittings, or results you're still awaiting.",
      },
      {
        // Splits fall at spaces: headings type in word by word, and a word cut in two would gain a space in the heading's name.
        title: { before: "See what ", marked: "fits,", after: " and why" },
        body: "Each rule links to the official source we read, with the date. If it doesn't fit, we show what you can still change.",
      },
    ],
  },
  limits: {
    title: { before: "What SeatDey ", marked: "does not", after: " do" },
    lines: [
      "It isn’t affiliated with JAMB or any university.",
      "It doesn’t promise admission. “Fits” means you meet the published minimums.",
      "It doesn’t predict cut-off marks or Post-UTME results.",
      "It doesn’t register you or contact JAMB for you.",
      "It doesn’t store your answers or ask for your name, phone number or JAMB number.",
      "It doesn’t guess. A course without a confirmed rule gets “Can’t tell”.",
    ],
  },
  cover: {
    title: "What we cover",
    coverage:
      "{courses} courses at {institutions} institutions, checked against official sources. {verified} are confirmed by two official sources; the rest are marked “One source” or “Sources disagree”. Anything else gets “Can't tell”.",
    sourcesLink: "See sources and coverage",
    tests: {
      before: "SeatDey is tested against {checks} admission cases with ",
      marked: "known answers",
      after: " and {parse} checks of SeatDey’s own message reader, the backup when Gemini can’t answer. Latest run, {date}: {passing}.",
    },
    allPassing: "all passing",
    somePassing: "{passed} of {total} passing",
    report: "See the test report",
  },
  faq: {
    title: "Questions",
    official: {
      q: "Is SeatDey official?",
      a: "No. We read JAMB and university publications and link to each one. Always confirm on JAMB IBASS before you register.",
    },
    fits: {
      q: "Does “Fits” mean I'm admitted?",
      a: "No. It means you meet the published minimums. Post-UTME screening, catchment and quotas still apply.",
    },
    data: {
      q: "Where does the data come from?",
      a: "Official publications from JAMB IBASS and each university, with the date we read them. Where a second official source exists we compare the two, and every result shows whether a rule is “Verified” or rests on “One source”. See Sources.",
    },
    privacy: {
      q: "Do you keep my details?",
      withAi:
        "Step by step: your answers stay in your browser. If you type a message, it is sent once to {llm} to fill the form, with names and phone numbers removed first. SeatDey does not store it. The AI provider's free tier may use submitted text to improve its products, so leave out personal details.",
      withoutAi:
        "Step by step: your answers stay in your browser. If you type a message, SeatDey's server reads it once with its own rules to fill the form and does not store it. Leave out personal details anyway.",
    },
    missing: {
      q: "My course isn't listed. What now?",
      a: "We only cover courses we could check against official sources. For others we say “Can't tell” and link to JAMB IBASS.",
    },
  },
};
