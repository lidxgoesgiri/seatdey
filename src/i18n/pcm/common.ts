import type { common as enCommon } from "../en/common";

// Nigerian Pidgin. Brand, exam and school names, numbers and dates stay as they are written in English.
export const common: typeof enCommon = {
  skipToContent: "Jump go main content",
  opensInNewTab: "(e go open for new tab)",
  close: "Close am",
  notifications: "Notice",
  header: {
    navLabel: "Main",
    sources: "Sources",
    faq: "Questions",
    check: "Check",
    menu: "Menu",
    language: "Language",
    languages: { en: "EN", pcm: "Pidgin" },
    darkMode: "Change am to dark mode",
    lightMode: "Change am to light mode",
  },
  footer: {
    whatTitle: "Wetin SeatDey be",
    whatBody:
      "Na free way to check the minimum wey dem publish, before JAMB registration close. E no be admission offer, and SeatDey no be part of JAMB or any university. Always confirm for {ibass}.",
    ibass: "JAMB IBASS",
    rulesTitle: "Where we get the rules",
    rulesRead: "JAMB IBASS brochures and university admission notices, wey we read {date}.",
    rulesUndated: "JAMB IBASS brochures and university admission notices.",
    rulesCount:
      "For {verified} out of {total} courses, two official sources gree; we mark the rest as “Na one source” or “Sources no gree”. Every rule for your result get link to where e come from.",
    answersTitle: "Your answers",
    answersBody:
      "The check dey run inside your browser, and SeatDey no dey keep anything wey you enter. If you type message, we go send am one time so we fit read am. If you share link, the link itself dey carry your answers.",
    sourcesLink: "Sources and wetin we cover",
    reportMistake: "Report mistake",
    code: "Code dey GitHub",
  },
  offline: "Network no dey. The check still dey work for this page.",
  error: {
    title: "Something spoil for our side.",
    body: "Try am again, or start new check.",
    retry: "Try again",
    newCheck: "Start new check",
  },
  notFound: {
    title: "We no fit find this page.",
    body: "Maybe the link don old, or dem type am wrong.",
    check: "Check my course",
    home: "Home",
  },
  verdict: {
    FITS: "E fit",
    AT_RISK: "Risk dey",
    DOES_NOT_FIT: "E no fit",
    CANT_TELL: "We no sure",
  },
  status: {
    verified: "Two sources gree",
    oneSource: "Na one source",
    sourcesDisagree: "Sources no gree",
    cantTell: "We no sure",
  },
  statusMeaning: {
    verified: "Two official sources talk the same thing.",
    oneSource: "Na only one official source confirm am. Check JAMB IBASS before you register.",
    sourcesDisagree: "Official sources talk different things, so we no fit talk am for sure. Check JAMB IBASS and the university website.",
    cantTell: "We never fit confirm wetin this course need, so we no judge am. Check JAMB IBASS.",
  },
};
