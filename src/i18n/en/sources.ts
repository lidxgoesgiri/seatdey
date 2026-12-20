// Plain strings (no `as const`); plurals and numbers go through {placeholders} or small functions in this file.
// English is the default locale: these match the pre-i18n /sources copy word for word.
export const sources = {
  title: "Sources and coverage",
  intro: "We hold requirements for {courses} courses at {institutions} institutions. Everything else gets “Can't tell” and a link to JAMB IBASS.",
  onThisPage: "On this page",
  methodTitle: "How we check",
  // {verified} and {oneSourceLabel} carry hand-drawn marks, so each locale places them in its own word order.
  method: (disagree: number) =>
    `Every requirement comes from an official publication (JAMB IBASS or the institution). Where a second official source exists we compare the two: {verified} of {total} courses are “Verified” by both, {oneSource} rest on “{oneSourceLabel}”, and {disagree} ${disagree === 1 ? "has" : "have"} “Sources disagree”.`,
  methodLatest:
    "The live IBASS brochure wins over older PDF editions; when two official sources of the same edition disagree, we say “Can't tell”.",
  methodNoGuess: "We never guess a cut-off or turn an aggregate cut-off into a UTME score.",
  methodDates: "Each source shows the date we read it. Data version {version}.",
  labelsTitle: "What the labels mean",
  nationalNav: "National minimum",
  nationalTitle: "National minimum ({cycle})",
  degree: "Degree courses",
  nursingCollege: "Colleges of Nursing",
  nationalDiploma: "National Diploma",
  minAge: "Minimum age",
  utme: "UTME ({cycle})",
  olevel: "O'level",
  postUtme: "Post-UTME minimum",
  postUtmeScore: "{score} ({cycle})",
  postUtmeFirstChoice: "{score} ({cycle}), first choice only",
  noRequirement: "No verified requirement yet. Check JAMB IBASS.",
  official: "Official",
  secondary: "Secondary",
  read: "read {date}",
  secondAgrees: "second check: {edition} (agrees)",
  secondDisagrees: "second check: {edition} (disagrees)",
  finder: {
    title: "Find a course",
    label: "Search courses",
    placeholder: "Nursing, Law, UNILAG…",
    all: "All",
    count: "{shown} of {total} courses",
    empty: "No course matches. Try another name or clear the search.",
    clear: "Clear",
  },
};
