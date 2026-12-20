// Deterministic eligibility engine (PRD §7.3, ADR 0001). Pure: no I/O, no clock — `asOf` is passed in.
import {
  GRADES,
  SUBJECTS,
  type CheckResult,
  type Grade,
  type Field,
  type InstitutionFile,
  type National,
  type Outcome,
  type Profile,
  type Reason,
  type Requirement,
  type Source,
  type Verdict,
} from "@/contracts";

export type Dataset = { dataVersion: string; national: National[]; fields: Field[]; institutions: InstitutionFile[] };

const subjectName = (id: string) => SUBJECTS.find((s) => s.id === id)?.name ?? id;
const listNames = (ids: string[]) => ids.map(subjectName).join(", ");

function checkUtme(profile: Profile, req: Requirement): Reason[] {
  const have = new Set(profile.utme.combination);
  const missing = req.utme.required.filter((s) => s !== "english" && !have.has(s));
  const remaining = profile.utme.combination.filter((s) => !req.utme.required.includes(s));
  const groupsMet = satisfyGroups(req.utme.oneOf.map((g) => ({ pick: g.pick, eligible: g.from.filter((s) => remaining.includes(s)) })));
  const fail = (code: string, text: string): Reason => ({ area: "utme", status: "fail", code, text, source: req.utme.source });
  if (missing.length || !groupsMet)
    return [
      ...missing.map((s) => ({ ...fail("UTME_REQUIRED_MISSING", `${subjectName(s)} is required in your UTME subjects for this course.`), subjects: [s] })),
      ...(groupsMet ? [] : req.utme.oneOf.map((g) => fail("UTME_ONEOF_UNMET", `Choose ${g.pick} of ${listNames(g.from)} as your UTME subjects.`))),
    ];
  return [
    {
      area: "utme",
      status: "pass",
      code: "UTME_OK",
      text: `Your UTME subjects match this course: English, ${listNames(profile.utme.combination)}.`,
      source: req.utme.source,
    },
  ];
}

type Sitting = Profile["olevel"]["sittings"][number];
type Olevel = Requirement["olevel"];

const gradeIndex = (g: Grade) => GRADES.indexOf(g);
const CREDIT = gradeIndex("C6");
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function bestGrades(sittings: Sitting[]): Map<string, number> {
  const best = new Map<string, number>();
  for (const s of sittings) for (const { subject, grade } of s.grades) best.set(subject, Math.min(best.get(subject) ?? 99, gradeIndex(grade)));
  return best;
}

/** Can every group take `pick` distinct subjects from its eligible list, never reusing one? Small backtracking. */
function satisfyGroups(groups: { pick: number; eligible: string[] }[], used = new Set<string>()): boolean {
  if (!groups.length) return true;
  const [group, ...rest] = groups;
  const open = group.eligible.filter((s) => !used.has(s));
  const choose = (start: number, picked: string[]): boolean =>
    picked.length === group.pick
      ? satisfyGroups(rest, new Set([...used, ...picked]))
      : open.slice(start).some((s, i) => choose(start + i + 1, [...picked, s]));
  return choose(0, []);
}

/** Does a credit in this subject count toward the course's credits? */
type Counts = (subject: string) => boolean;
const countsAll: Counts = () => true;

/** An institution's list of subjects that count, plus any subject the course's own requirement names. */
export function creditCounter(ol: Olevel, institution: InstitutionFile): Counts {
  const listed = institution.creditSubjects && new Set(institution.creditSubjects.subjects);
  if (!listed) return countsAll;
  const named = new Set([...ol.required.map((r) => r.subject), ...ol.oneOf.flatMap((g) => g.from)]);
  return (subject) => listed.has(subject) || named.has(subject);
}

function olevelGaps(best: Map<string, number>, ol: Olevel, counts: Counts = countsAll) {
  const credits = [...best].filter(([subject, i]) => i <= CREDIT && counts(subject)).length;
  const missing: { subject: string; need: number }[] = [];
  const low: { subject: string; have: number; need: number }[] = [];
  for (const { subject, minGrade } of ol.required) {
    const have = best.get(subject);
    const need = gradeIndex(minGrade);
    if (have === undefined) missing.push({ subject, need });
    else if (have > need) low.push({ subject, have, need });
  }
  const required = new Set(ol.required.map((r) => r.subject));
  const groups = ol.oneOf.map((g) => ({
    ...g,
    eligible: g.from.filter((s) => !required.has(s) && (best.get(s) ?? 99) <= gradeIndex(g.minGrade)),
  }));
  return { credits, missing, low, groups, groupsMet: satisfyGroups(groups) };
}

const subsets = <T,>(xs: T[]): T[][] => xs.reduce<T[][]>((acc, x) => [...acc, ...acc.map((s) => [...s, x])], [[]]).filter((s) => s.length);

function meets(sittings: Sitting[], ol: Olevel, counts: Counts): boolean {
  return ol.sittingOptions.some((opt) =>
    subsets(sittings).some((sub) => {
      if (sub.length > opt.maxSittings) return false;
      const g = olevelGaps(bestGrades(sub), ol, counts);
      return g.credits >= opt.minCredits && !g.missing.length && !g.low.length && g.groupsMet;
    }),
  );
}

function olevelNeeds(ol: Olevel): string {
  const options = ol.sittingOptions.map((o) => `${plural(o.minCredits, "credit")} in ${o.maxSittings === 1 ? "one sitting" : "at most two sittings"}`);
  const including = ol.required.length ? `, including ${listNames(ol.required.map((r) => r.subject))}` : "";
  return `${options.join(" or ")}${including}`;
}

function checkOlevel(profile: Profile, req: Requirement, institution: InstitutionFile): Reason[] {
  const ol = req.olevel;
  const reason = (status: Reason["status"], code: string, text: string, source = ol.source): Reason => ({ area: "olevel", status, code, text, source });
  const sittingRule = ol.sittingSource ?? ol.source;
  const counts = creditCounter(ol, institution);
  const actual = profile.olevel.sittings;
  if (actual.length && meets(actual, ol, counts)) return [reason("pass", "OLEVEL_OK", `Your O'level results meet this course's minimum: ${olevelNeeds(ol)}.`)];

  // Credits left out of the count above, said once so the credit total below adds up for the candidate.
  const notCounted = [...bestGrades(actual)].filter(([subject, i]) => i <= CREDIT && !counts(subject)).map(([subject]) => subject);
  const notCountedNote: Reason[] =
    notCounted.length && institution.creditSubjects
      ? [
          reason(
            "info",
            "OLEVEL_NOT_COUNTED",
            `${institution.shortName} doesn't count ${listNames(notCounted)} toward these credits: ${notCounted.length === 1 ? "it isn't" : "they aren't"} on its list of matriculating subjects.`,
            institution.creditSubjects.source,
          ),
        ]
      : [];

  // Awaited results are judged at their best possible grade. They may finish an existing sitting
  // (results held back) or arrive as a new one (a resit), so either reading can make it a risk rather than a fail.
  const awaiting = profile.olevel.awaiting;
  const pending: Sitting = { exam: "WAEC", grades: awaiting.map((subject) => ({ subject, grade: "A1" })) };
  const all: Sitting[] = awaiting.length ? [...actual, pending] : actual;
  const completed = actual.map((_, i) => actual.map((s, j) => (j === i ? { ...s, grades: [...s.grades, ...pending.grades] } : s)));
  if (awaiting.length && [all, ...completed].some((sittings) => meets(sittings, ol, counts)))
    return [
      reason("risk", "OLEVEL_AWAITING", `Your ${listNames(awaiting)} ${awaiting.length === 1 ? "result is" : "results are"} pending. This course needs ${olevelNeeds(ol)}.`),
      ...notCountedNote,
    ];

  // Diagnose on the most generous view: every sitting combined, awaited results at their best.
  const gaps = olevelGaps(bestGrades(all), ol, counts);
  const reasons = [
    ...gaps.missing.map((m) => reason("fail", "OLEVEL_REQUIRED_MISSING", `${subjectName(m.subject)} is missing from your O'level results; this course needs at least ${GRADES[m.need]}.`)),
    ...gaps.low.map((l) => reason("fail", "OLEVEL_GRADE_LOW", `You need at least ${GRADES[l.need]} in ${subjectName(l.subject)}; your best grade is ${GRADES[l.have]}.`)),
  ];
  if (!gaps.groupsMet)
    reasons.push(
      ...gaps.groups.map((g) => reason("fail", "OLEVEL_ONEOF_UNMET", `You need at least ${GRADES[gradeIndex(g.minGrade)]} in ${g.pick} of ${listNames(g.from)}.`)),
    );
  if (!reasons.length) {
    const allowsAll = ol.sittingOptions.some((o) => o.maxSittings >= all.length);
    const fewest = Math.min(...ol.sittingOptions.map((o) => o.minCredits));
    const maxSittings = Math.max(...ol.sittingOptions.map((o) => o.maxSittings));
    if (!allowsAll && gaps.credits >= fewest)
      reasons.push(reason("fail", "OLEVEL_SITTINGS", `This course needs its credits from ${maxSittings === 1 ? "one sitting" : `at most ${maxSittings} sittings`}; yours are spread across ${all.length}.`, sittingRule));
    else reasons.push(reason("fail", "OLEVEL_CREDITS_SHORT", `You have ${plural(gaps.credits, "credit")}; this course needs ${olevelNeeds(ol)}.`, sittingRule));
  }
  return [...reasons, ...notCountedNote];
}

function latestNational(national: National[], cycle: number): National | undefined {
  return national.filter((n) => n.cycle <= cycle).sort((a, b) => b.cycle - a.cycle)[0];
}

function checkScore(
  profile: Profile,
  req: Requirement,
  national: National | undefined,
  institution: InstitutionFile,
): { reasons: Reason[]; score: Verdict["score"] } {
  const reasons: Reason[] = [];
  const post = req.postUtme;
  const thresholds = [
    national && { value: national.minUtme.degree, cycle: national.cycle, source: national.source, national: true },
    post && { value: post.minUtme, cycle: post.cycle, source: post.source, national: false },
  ].filter((t) => !!t);
  if (!thresholds.length) return { reasons, score: undefined };
  const binding = thresholds.reduce((a, b) => (b.value > a.value ? b : a));
  const where = binding.national ? "the national minimum for degree courses" : `${institution.shortName}'s minimum for its Post-UTME screening`;

  const s = profile.utme.score;
  if (profile.utme.status === "planned" || s === undefined)
    reasons.push({
      area: "score",
      status: "info",
      code: "SCORE_TARGET",
      text: `You need at least ${binding.value} in UTME, ${where} (${binding.cycle}).${post ? "" : ` We couldn't find ${institution.shortName}'s own Post-UTME minimum, and it may be higher.`}`,
      source: binding.source,
    });
  else if (national && s < national.minUtme.degree)
    reasons.push({ area: "score", status: "fail", code: "SCORE_BELOW_NATIONAL", text: `Your UTME score of ${s} is below the national minimum of ${national.minUtme.degree} for degree courses (${national.cycle}).`, source: national.source });
  else if (post && s < post.minUtme)
    reasons.push({ area: "score", status: "fail", code: "SCORE_BELOW_POSTUTME", text: `${institution.shortName} only screens candidates who scored ${post.minUtme} or more in UTME (${post.cycle}).`, source: post.source });
  else if (!post)
    reasons.push({ area: "score", status: "risk", code: "SCORE_POSTUTME_UNKNOWN", text: `We couldn't find ${institution.shortName}'s Post-UTME minimum. Check its admissions page before you register.` });
  else {
    reasons.push({ area: "score", status: "pass", code: "SCORE_OK", text: `Your UTME score of ${s} meets ${where} of ${binding.value} (${binding.cycle}).`, source: binding.source });
    // Same rule as a subject requirement: a minimum only one source confirms can't support a Fits.
    if (!verified(post.source))
      reasons.push({
        area: "score",
        status: "risk",
        code: "VERIFY_SOURCE",
        text: `We could confirm ${institution.shortName}'s Post-UTME minimum from only one source. Check its admissions page before you register.`,
        source: post.source,
      });
  }

  if (post?.firstChoiceOnly)
    reasons.push({ area: "score", status: "info", code: "FIRST_CHOICE", text: `${institution.shortName} only screens candidates who chose it as their first choice.`, source: post.source });

  const lastCycle = Math.max(...req.cutoffs.map((c) => c.cycle));
  const last = req.cutoffs.filter((c) => c.cycle === lastCycle);
  if (last.length)
    reasons.push({
      area: "score",
      status: "info",
      code: "CUTOFF_AGGREGATE",
      text: `Last cut-off (${lastCycle}, an aggregate of UTME, O'level and Post-UTME): ${last.map((c) => `${c.list} ${c.value}`).join(", ")}.`,
      source: last[0].source,
    });

  return {
    reasons,
    score: {
      minUtme: binding.value,
      minIsNational: binding.national,
      cycle: binding.cycle,
      firstChoiceOnly: post?.firstChoiceOnly ?? false,
      lastCutoffs: last.map(({ list, value, cycle, formula }) => ({ list, value, cycle, formula })),
    },
  };
}

function outcomeOf(reasons: Reason[]): Outcome {
  if (reasons.some((r) => r.status === "fail")) return "DOES_NOT_FIT";
  if (reasons.some((r) => r.status === "unknown")) return "CANT_TELL";
  if (reasons.some((r) => r.status === "risk")) return "AT_RISK";
  return "FITS";
}

const SUBJECT_RULES = new Set(["UTME_REQUIRED_MISSING", "UTME_ONEOF_UNMET", "OLEVEL_REQUIRED_MISSING", "OLEVEL_GRADE_LOW", "OLEVEL_ONEOF_UNMET"]);
const verified = (s: Source) => s.kind === "official" && s.secondCheck?.agrees === true;

function requirementReasons(profile: Profile, req: Requirement, institution: InstitutionFile): Reason[] {
  let reasons = [...checkUtme(profile, req), ...checkOlevel(profile, req, institution)];

  // A published special consideration may cover a failed subject rule, so it is a risk to check, not a fail.
  if (req.considerations.length && reasons.some((r) => r.status === "fail" && SUBJECT_RULES.has(r.code))) {
    reasons = reasons.map((r) => (r.status === "fail" && SUBJECT_RULES.has(r.code) ? { ...r, status: "risk" } : r));
    reasons.push(
      ...req.considerations.map((c): Reason => ({
        area: "consideration",
        status: "risk",
        code: "SPECIAL_CONSIDERATION",
        text: `${institution.shortName} lists a special consideration: "${c.text}" Check whether it applies to you.`,
        source: c.source,
      })),
    );
  }

  reasons.push(
    ...req.conflicts.map((c): Reason => ({
      area: "conflict",
      status: "unknown",
      code: "SOURCES_DISAGREE",
      text: `Two official sources disagree on this course: ${c.text} Check JAMB IBASS and ${institution.shortName}'s website.`,
      source: c.sources[0],
    })),
  );

  const unverified = [req.utme.source, req.olevel.source].find((s) => !verified(s));
  if (unverified)
    reasons.push({
      area: unverified === req.utme.source ? "utme" : "olevel",
      status: "risk",
      code: "VERIFY_SOURCE",
      text: "We could confirm this course's requirements from only one source. Check JAMB IBASS before you register.",
      source: unverified,
    });
  return reasons;
}

function lastMerit(req: Requirement | null): number | undefined {
  const merit = req?.cutoffs.filter((c) => c.list === "merit") ?? [];
  const lastCycle = Math.max(...merit.map((c) => c.cycle));
  return merit.find((c) => c.cycle === lastCycle)?.value;
}

const RANK: Record<Outcome, number> = { FITS: 0, AT_RISK: 1, CANT_TELL: 2, DOES_NOT_FIT: 3 };

/** PRD §7.3 rule 8: (a) lower merit cut-off at the same institution, (b) same Field elsewhere; never DOES_NOT_FIT. */
function alternativesFor(profile: Profile, dataset: Dataset): CheckResult["alternatives"] {
  const all = dataset.institutions.flatMap((i) => i.programmes.map((p) => ({ ...p, institution: i })));
  const target = all.find((p) => p.id === profile.target.programmeId);
  if (!target) return [];
  const targetMerit = lastMerit(target.requirement);
  const lowerHere = (p: (typeof all)[number]) =>
    p.institution.id === target.institution.id && targetMerit !== undefined && (lastMerit(p.requirement) ?? Infinity) < targetMerit;
  const sameFieldElsewhere = (p: (typeof all)[number]) => p.institution.id !== target.institution.id && p.fieldId === target.fieldId;
  const sameCourse = (p: (typeof all)[number]) => p.name === target.name;
  const perPlace = (fieldId: string) => {
    const d = dataset.fields.find((f) => f.id === fieldId)?.demand;
    return d?.quota ? d.applications / d.quota : Infinity;
  };

  return all
    .filter((p) => p.id !== target.id && (lowerHere(p) || sameFieldElsewhere(p)))
    .map((p) => ({ p, v: verdictFor({ ...profile, target: { programmeId: p.id } }, dataset) }))
    .filter(({ v }) => v.outcome !== "DOES_NOT_FIT")
    // Applicants per place is per field, so within a field it ties; the same course elsewhere and lower cut-offs here go first.
    .sort(
      (a, b) =>
        RANK[a.v.outcome] - RANK[b.v.outcome] ||
        Number(sameCourse(b.p)) - Number(sameCourse(a.p)) ||
        Number(lowerHere(b.p)) - Number(lowerHere(a.p)) ||
        perPlace(a.p.fieldId) - perPlace(b.p.fieldId) ||
        a.p.name.localeCompare(b.p.name),
    )
    .map(({ p, v }) => {
      const concern = v.reasons.find((r) => r.status === "risk" || r.status === "unknown")?.text;
      const merit = lastMerit(p.requirement);
      const cutoff = lowerHere(p) ? `Lower cut-off last cycle at ${p.institution.shortName} (${merit} vs ${targetMerit}). ` : "";
      // Without a UTME score only subjects and grades were checked, so the line must not claim more.
      const met = v.reasons.some((r) => r.code === "SCORE_TARGET") ? "Subjects and grades meet the published minimums." : "Meets the published minimums.";
      return { programmeId: p.id, outcome: v.outcome, why: cutoff + (concern ?? met) };
    });
}

function verdictFor(profile: Profile, dataset: Dataset): Verdict {
  const programmeId = profile.target.programmeId;
  const institution = dataset.institutions.find((i) => i.programmes.some((p) => p.id === programmeId));
  const req = institution?.programmes.find((p) => p.id === programmeId)?.requirement;
  const reasons: Reason[] = [];
  let score: Verdict["score"];
  if (!institution)
    reasons.push({ area: "utme", status: "unknown", code: "UNKNOWN_PROGRAMME", text: "We don't cover this course yet. Check JAMB IBASS before you register." });
  else if (!req)
    reasons.push({ area: "utme", status: "unknown", code: "NO_DATA", text: "We don't have verified requirements for this course yet. Check JAMB IBASS before you register." });
  else {
    reasons.push(...requirementReasons(profile, req, institution));
    const scored = checkScore(profile, req, latestNational(dataset.national, req.cycle), institution);
    reasons.push(...scored.reasons);
    score = scored.score;
  }
  return { programmeId, outcome: outcomeOf(reasons), reasons, score };
}

export function checkProfile(profile: Profile, dataset: Dataset, { asOf }: { asOf: string }): CheckResult {
  return {
    verdict: verdictFor(profile, dataset),
    alternatives: alternativesFor(profile, dataset),
    dataVersion: dataset.dataVersion,
    asOf,
  };
}
