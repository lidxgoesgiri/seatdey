import type { landing as enLanding } from "../en/landing";

// Nigerian Pidgin. Brand, exam and school names, numbers, dates and the example messages stay as they are.
export const landing: typeof enLanding = {
  countdown: {
    // One line at 360px: the text has 286px there (measured 283px with "30 days left" in the real font).
    closes: "UTME 2027 registration go end 17 Jan",
    daysLeft: "{days} days left",
    lastDay: "na today",
  },
  hero: {
    title: { before: "Find the course where ", marked: "seat", after: " dey wait for you." },
    lead: "Check your UTME subjects, O'level grades and score against the requirements wey dem publish. E free, you no need to sign up.",
    cta: "Check my course",
    coverage: "{courses} courses · {universities} universities · official sources wey we read {date}.",
    coverageUndated: "{courses} courses · {universities} universities · official sources.",
    seeSources: "See dem",
    independent: "SeatDey no be part of JAMB or any university. To reach the minimum no mean say you don get admission.",
    ai: { before: "AI ", marked: "no dey", after: " decide your result. Na the requirements wey dem publish dey decide am, line by line." },
  },
  pidgin: {
    title: "Just type am",
    languages: { before: "English or ", marked: "Pidgin" },
    label: "Write your grades and course the way you go text your friend. We go fill the form, you go check am.",
    examples: "Tap one example message:",
    tryExample: "Use the example",
    readMessage: "Read my message",
    privacy: "No put your name or phone number. We go read the message one time, we no go keep am.",
  },
  samples: {
    title: "Sample candidates, no be real people:",
    named: "Example: {name}, {label}. Result na {outcome}",
    unnamed: "Example: {label}. Result na {outcome}",
    labels: {
      "demo-unilag-medicine-195": "Medicine for UNILAG · score na 195",
      "demo-ui-law-pending-literature": "Law for UI · Literature result never out",
      "demo-ui-law-two-sittings": "Law for UI · 6 credits from 2 sittings",
      "demo-ui-computer-science-250": "Computer Science for UI · score na 250",
      "demo-unilag-nursing-no-physics": "Nursing for UNILAG · no Physics for UTME",
      "demo-unilag-computer-science-no-further-maths": "Computer Science for UNILAG · no Further Maths",
      "demo-ui-medicine-no-physics": "Medicine for UI · no Physics for UTME",
    },
  },
  seats: {
    title: { before: "Seats dey wait, but no be always where ", marked: "everybody", after: " dey apply." },
    body: "Each seat wey full here na place wey person don take; the green one fit be your own.",
    source: "Source: Edugist",
    caption:
      "2026 admission session, for the whole country: as at November 2026, 701,805 out of 1,352,297 admission places (52%) still dey empty.",
  },
  jamb: {
    title: "Wetin JAMB new check no dey cover",
    body: {
      before: "For UTME 2027, JAMB registration tool dey stop wrong subject combination. But e no dey check your ",
      marked: "O’level",
      after:
        " results. SeatDey also dey check your O’level credits and sittings, results wey you still dey wait for, and each university Post-UTME minimum where dem publish am. Then e go find other courses wey your results fit.",
    },
    sourceEduTimes: "Source: EduTimes Africa",
    sourceTribune: "Tribune",
  },
  how: {
    title: "How e dey work",
    steps: [
      {
        title: { before: "Tell us your ", marked: "course", after: " and UTME subjects" },
        body: "Pick the course first, so every next step go show wetin e need.",
      },
      {
        title: { before: "Add your ", marked: "O'level grades" },
        body: "WAEC, NECO or NABTEB, one or two sittings, or results wey you still dey wait for.",
      },
      {
        title: { before: "See wetin ", marked: "fit", after: " you, and why" },
        body: "Each rule get link to the official source wey we read, with the date. If e no fit, we go show you wetin you fit still change.",
      },
    ],
  },
  limits: {
    title: { before: "Wetin SeatDey ", marked: "no dey", after: " do" },
    lines: [
      "E no be part of JAMB or any university.",
      "E no dey promise admission. “E fit” mean say you reach the minimum wey dem publish.",
      "E no dey predict cut-off mark or Post-UTME result.",
      "E no dey register you, and e no dey contact JAMB for you.",
      "E no dey keep your answers, and e no go ask for your name, phone number or JAMB number.",
      "E no dey guess. Course wey no get confirmed rule go get “We no sure”.",
    ],
  },
  cover: {
    title: "Wetin we cover",
    coverage:
      "{courses} courses for {institutions} institutions, wey we check against official sources. For {verified} of dem, two official sources gree; we mark the rest as “Na one source” or “Sources no gree”. Anything else go get “We no sure”.",
    sourcesLink: "See sources and wetin we cover",
    tests: {
      before: "We test SeatDey with {checks} admission cases wey we ",
      marked: "know the answer",
      after: " already, and {parse} checks of how SeatDey own reader dey read message, the one wey dey work when Gemini no answer. Last run, {date}: {passing}.",
    },
    allPassing: "all of dem pass",
    somePassing: "{passed} out of {total} pass",
    report: "See the test report",
  },
  faq: {
    title: "Questions",
    official: {
      q: "SeatDey na official website?",
      a: "No. We dey read JAMB and university publications, and we dey put link to each one. Always confirm for JAMB IBASS before you register.",
    },
    fits: {
      q: "If e talk “E fit”, e mean say dem don admit me?",
      a: "No. E mean say you reach the minimum wey dem publish. Post-UTME screening, catchment and quota still dey.",
    },
    data: {
      q: "Where the data come from?",
      a: "Official publications from JAMB IBASS and each university, with the date wey we read dem. Where second official source dey, we compare the two, and every result go show whether each rule get “Two sources gree” or “Na one source”. Check Sources.",
    },
    privacy: {
      q: "Una dey keep my details?",
      withAi:
        "If you answer step by step, your answers dey stay inside your browser. If you type message, we go send am one time to {llm} make e fill the form, after we don comot names and phone numbers. SeatDey no dey keep am. The free tier of the AI provider fit use the text wey you send to improve their products, so no put your personal details.",
      withoutAi:
        "If you answer step by step, your answers dey stay inside your browser. If you type message, SeatDey server go read am one time with im own rules to fill the form, and e no go keep am. Still, no put your personal details.",
    },
    missing: {
      q: "My course no dey the list. Wetin I go do?",
      a: "We only cover courses wey we fit check against official sources. For the others we go talk “We no sure” and give you the JAMB IBASS link.",
    },
  },
};
