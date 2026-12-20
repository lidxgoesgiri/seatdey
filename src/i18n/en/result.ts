// Plain strings (no `as const`); plurals and numbers go through {placeholders} or small functions in this file.
// The result page (/r). English is the default locale and e2e reads it, so these match the pre-i18n copy word for word.
// Rule sentences and official quotes come from the engine and the data, and stay in English in every locale.
export const result = {
  announce: "{label}. {counts}.",
  loading: "Loading your check",
  broken: {
    title: "This link is broken or incomplete.",
    body: "It may have been cut short when it was shared.",
    cta: "Check my course",
  },
  demo: { badge: "Demo", note: "Sample profile, not a real person." },
  shared: { title: "Shared result", body: "Someone shared their check with you.", link: "Check your own" },
  changed: { title: "Requirements changed since this link was made", body: "This page uses today's data." },
  line: {
    fits: "You meet the published minimums for this course.",
    fitsNoScore: "Your subjects and grades meet the published minimums. Your UTME score isn't checked yet: see the score you need below.",
    atRisk: { one: "You meet most minimums, but {n} thing needs attention.", many: "You meet most minimums, but {n} things need attention." },
    doesNotFit: { one: "{n} requirement not met. Here's what you can still change.", many: "{n} requirements not met. Here's what you can still change." },
    cantTell: "We don't have verified requirements for this course yet.",
  },
  fitsNote: { scored: "Meets published minimums — not an admission offer.", noScore: "Subjects and grades only — not an admission offer." },
  meta: { cycle: "UTME {cycle}", read: "read {date}", checkedOn: "Checked on {host}" },
  counts: { notMet: "{n} not met", toCheck: "{n} to check", met: "{n} met", noScore: "UTME score not checked yet" },
  legend: "What “{status}” and the other labels mean",
  // Accessible names of the status glyphs on reason rows and course cards.
  glyph: { pass: "Met", risk: "Check this", fail: "Not met", unknown: "No data", info: "Good to know" },
  next: {
    title: "What you can do now",
    replace: "Replace {spare} with {needed} in your UTME subjects before registration closes on {date}.",
    add: "Add {needed} to your UTME subjects before registration closes on {date}.",
    // {rule} is the engine's English sentence without its full stop.
    utme: "{rule} before registration closes on {date}.",
    national: "Aim for {min} or more in UTME 2027; no university can screen you below it",
    postUtme: "Aim for {min} or more in UTME 2027",
    grade: "Get at least {grade} in {subject} at a resit (WAEC, NECO or GCE)",
    missing: "Add {subject} at a resit (WAEC, NECO or GCE)",
    // A course that takes every credit from one sitting can't add a resit to the old results.
    gradeOneSitting: "Get every credit this course needs in one new sitting (WAEC, NECO or GCE), with at least {grade} in {subject}",
    missingOneSitting: "Get every credit this course needs in one new sitting (WAEC, NECO or GCE), including {subject}",
    // {step} is one of the four lines above; {below} says which of the courses listed below to pick.
    alone: "{step}.",
    orBelow: "{step}, or pick one of the courses below that {below}.",
    belowScore: "screens at your score",
    belowGrades: "your grades fit",
    ibass: "Check this course on JAMB IBASS",
  },
  // The engine's sentences that state no rule, word for word (src/engine/index.ts). copy.ts `engineText` swaps them into
  // the reader's language outside "What we checked"; a sentence the engine rewords no longer matches and stays in English.
  engine: {
    noData: "We don't have verified requirements for this course yet. Check JAMB IBASS before you register.",
    unknownProgramme: "We don't cover this course yet. Check JAMB IBASS before you register.",
    verifySource: "We could confirm this course's requirements from only one source. Check JAMB IBASS before you register.",
    meets: "Meets the published minimums.",
    meetsNoScore: "Subjects and grades meet the published minimums.",
    // Opens an alternative's line: {merit} is its last merit cut-off, {target} the chosen course's.
    lowerCutoff: "Lower cut-off last cycle at {school} ({merit} vs {target}).",
  },
  checked: {
    title: "What we checked",
    // Split around the words that get a hand-drawn underline; each locale owns its whole sentence.
    methodBefore: "Each line compares your answers with a published rule. ",
    methodMarked: "No AI decides",
    methodAfter: " this result.",
    // Shown only when it has text (Pidgin): the rule lines stay in English.
    rulesInEnglish: "",
  },
  area: {
    utme: "UTME subjects",
    olevel: "O'level",
    score: "UTME score",
    consideration: "Special consideration",
    conflict: "Sources disagree",
  },
  reason: { official: "Official source, read {date}", secondary: "Read on {date}", source: "Source", open: "Open source" },
  score: {
    title: "Score and cut-off",
    scale: "UTME score, out of 400",
    minimum: "Minimum: {min} ({cycle})",
    yoursNone: "Yours: {none}",
    none: "not written yet",
    yoursAbove: "Yours: {score}, at or above {whose}",
    yoursBelow: "Yours: {score}, below {whose}",
    national: "the national minimum",
    institution: "{institution}'s minimum",
    older: "The {cycle} minimums are not published yet, so this is the {scoreCycle} figure. It can change.",
    lastCutoff:
      "Last cut-off ({cycle}), aggregate out of 100. For reference only: it combines UTME, O'level and Post-UTME, so a UTME score alone can't be compared with it.",
    formula: "Formula: {formula}",
    noCutoff: "Last cut-off: no official list found.",
  },
  alts: {
    title: "Other courses for your results",
    tabs: "Other courses by result",
    FITS: "You meet the published minimums.",
    fitsNoScore: "Your subjects and grades meet the published minimums.",
    AT_RISK: "You might fit: check these first.",
    CANT_TELL: "Can't tell yet: no verified requirements.",
    demand: "{ratio} applicants per place · {where} ({cycle})",
    nationwide: "nationwide",
    fieldNationwide: "{field}, nationwide",
    demandUnknown: "Demand unknown",
    firstChoice: "{school} only screens candidates who chose it as their first choice.",
    showAll: "Show all {n}",
    showFewer: "Show fewer",
    none: "No other course we cover fits this profile yet.",
    noneLink: "See what we cover",
  },
  disclaimer:
    "SeatDey checks published minimums. It is not an admission offer. Post-UTME screening, catchment and quotas are not included. Always confirm on {ibass}.",
  share: {
    privacy: "The link carries your subjects, grades and score, so anyone who opens it sees them. Share it only with people you trust.",
    message: "I checked {course} on SeatDey: {label}. See why:",
    share: "Share",
    whatsapp: "Share on WhatsApp",
    copy: "Copy link",
    copied: "Link copied",
    copyFailed: "Couldn't copy. Long-press the address bar to copy the link.",
  },
  another: "Check another course",
  answers: {
    title: "Your answers",
    body: "What you told us. Change any answer to check again.",
    course: "Course",
    subjects: "UTME subjects",
    olevel: "O'level",
    score: "UTME score",
    awaiting: "Awaiting: {subjects}",
    none: "Not provided",
    notWritten: "Not written yet",
    change: "Change",
  },
};
