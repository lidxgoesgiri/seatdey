// Shell strings (header, menu sheet, toggles, footer, offline banner, error page, 404) and the shared result vocabulary.
// English is the default locale: e2e reads these, so they match the pre-i18n copy word for word.
export const common = {
  skipToContent: "Skip to content",
  opensInNewTab: "(opens in new tab)",
  close: "Close",
  // The toast region's name (Sonner's own default; it adds the keyboard shortcut).
  notifications: "Notifications",
  header: {
    navLabel: "Main",
    sources: "Sources",
    faq: "FAQ",
    check: "Check",
    menu: "Menu",
    language: "Language",
    // Each language names itself, so these stay the same in every locale.
    languages: { en: "EN", pcm: "Pidgin" },
    darkMode: "Switch to dark mode",
    lightMode: "Switch to light mode",
  },
  footer: {
    whatTitle: "What SeatDey is",
    whatBody:
      "A free check of published minimums before JAMB registration closes. It is not an admission offer, and it is not affiliated with JAMB or any university. Always confirm on {ibass}.",
    ibass: "JAMB IBASS",
    rulesTitle: "Where the rules come from",
    rulesRead: "JAMB IBASS brochures and university admission notices, read {date}.",
    rulesUndated: "JAMB IBASS brochures and university admission notices.",
    rulesCount:
      "{verified} of {total} courses are confirmed by two official sources; the rest are marked “One source” or “Sources disagree”. Each rule in a result links to its source.",
    answersTitle: "Your answers",
    answersBody:
      "The check runs in your browser, and SeatDey stores nothing you enter. A typed message is sent once so it can be read. A shared link carries your answers inside the link itself.",
    sourcesLink: "Sources and coverage",
    reportMistake: "Report a mistake",
    code: "Code on GitHub",
  },
  offline: "You're offline. Checks still work on this page.",
  error: {
    title: "Something broke on our side.",
    body: "Try again, or start a new check.",
    retry: "Try again",
    newCheck: "Start a new check",
  },
  notFound: {
    title: "We can't find that page.",
    body: "The link may be old or mistyped.",
    check: "Check my course",
    home: "Home",
  },
  // Keyed by the engine's Outcome, so `verdict[outcome]` works directly.
  verdict: {
    FITS: "Fits",
    AT_RISK: "At risk",
    DOES_NOT_FIT: "Does not fit",
    CANT_TELL: "Can't tell",
  },
  status: {
    verified: "Verified",
    oneSource: "One source",
    sourcesDisagree: "Sources disagree",
    cantTell: "Can't tell",
  },
  // Plain-language meaning of each status, with what the candidate should do about it.
  statusMeaning: {
    verified: "Two official sources say the same thing.",
    oneSource: "Only one official source confirmed it. Check JAMB IBASS before you register.",
    sourcesDisagree: "Official sources say different things, so we can't say for sure. Check JAMB IBASS and the university's website.",
    cantTell: "We couldn't confirm this course's requirements yet, so we don't judge it. Check JAMB IBASS.",
  },
};
