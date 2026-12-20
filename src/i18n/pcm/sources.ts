import type { sources as enSources } from "../en/sources";

// Nigerian Pidgin. Course and school names, editions, official quotes and requirement texts stay in English as published.
export const sources: typeof enSources = {
  title: "Sources and wetin we cover",
  intro: "We don gather requirements for {courses} courses from {institutions} schools. Any other course go get “We no sure” plus link to JAMB IBASS.",
  onThisPage: "For this page",
  methodTitle: "How we dey check",
  // Pidgin has no has/have split, so one sentence fits every count.
  method: () =>
    "Every requirement come from official publication (JAMB IBASS or the school). Where second official source dey, we compare the two: {verified} out of {total} courses get “Two sources gree”, {oneSource} get “{oneSourceLabel}”, and {disagree} get “Sources no gree”.",
  methodLatest:
    "The live IBASS brochure dey win over old PDF editions; if two official sources of the same edition no gree, we go talk “We no sure”.",
  methodNoGuess: "We no dey guess cut-off, and we no dey turn aggregate cut-off into UTME score.",
  methodDates: "Every source dey show the date wey we read am. Data version {version}.",
  labelsTitle: "Wetin the labels mean",
  nationalNav: "Minimum for the whole country",
  nationalTitle: "Minimum for the whole country ({cycle})",
  degree: "Degree courses",
  nursingCollege: "Colleges of Nursing",
  nationalDiploma: "National Diploma",
  minAge: "Age wey you must reach",
  utme: "UTME ({cycle})",
  olevel: "O'level",
  postUtme: "Lowest UTME score for Post-UTME",
  postUtmeScore: "{score} ({cycle})",
  postUtmeFirstChoice: "{score} ({cycle}), only if na your first choice",
  noRequirement: "We never confirm the requirement yet. Check JAMB IBASS.",
  official: "Official",
  secondary: "No be official",
  read: "we read am {date}",
  secondAgrees: "second check: {edition} (e gree)",
  secondDisagrees: "second check: {edition} (e no gree)",
  finder: {
    title: "Find your course",
    label: "Search for course",
    placeholder: "Nursing, Law, UNILAG…",
    all: "All",
    count: "{shown} out of {total} courses",
    empty: "No course match wetin you type. Try another name, or clear the search.",
    clear: "Clear am",
  },
};
