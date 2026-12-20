"use client";

import { Check, Plus, X } from "lucide-react";
import Link from "next/link";
import { GRADES, SUBJECTS, UTME_SUBJECT_IDS, type Requirement } from "@/contracts";
import { useApp } from "@/components/providers";
import { RoughMark } from "@/components/site/rough-mark";
import { ScrambleText } from "@/components/site/scramble-text";
import { Badge } from "@/components/ui/badge";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { creditCounter, type Dataset } from "@/engine";
import { REGISTRATION_CLOSES, splitTemplate } from "@/features/result/copy";
import { VerdictGlyph } from "@/features/result/verdict-glyph";
import { formatTemplate, type Dictionary } from "@/i18n";
import { findProgramme, freeChoices, olevelText, subjectName, utmeParts } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { courseKeywords, matchesCourse } from "./course-search";
import { creditProgress, errorText, type Draft, type Exam, type StepError } from "./draft";
import { GradePicker } from "./grade-picker";

type StepProps = { data: Dataset; draft: Draft; setDraft: (d: Draft) => void; errors: StepError[] };

const fieldError = (errors: StepError[], field: string, t: Dictionary) => (errors.some((e) => e.field === field) ? errorText(field, t.check.errors) : undefined);
const EMPTY_LINK = "inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4";

// Rule text (utmeParts, olevelText) stays in English as published; only the labels around it follow the language.
function Requires({ requirement }: { requirement: Requirement }) {
  const copy = useApp().t.check.course;
  const post = requirement.postUtme;
  // Each language puts the score where its sentence needs it; the cycle is filled first, wherever it sits.
  const [before, after] = post ? splitTemplate(post.firstChoiceOnly ? copy.atLeastFirstChoice : copy.atLeast, { cycle: post.cycle }, "score") : [];
  return (
    <dl className="grid gap-2 text-[0.9375rem]">
      <div>
        <dt className="text-sm text-muted-foreground">{copy.utme}</dt>
        <dd>{utmeParts(requirement.utme).join(" + ")}</dd>
      </div>
      <div>
        <dt className="text-sm text-muted-foreground">{copy.olevel}</dt>
        <dd>{olevelText(requirement.olevel)}</dd>
      </div>
      {post && (
        <div>
          <dt className="text-sm text-muted-foreground">{copy.screening}</dt>
          <dd>
            {before}
            <span className="font-mono font-semibold">{post.minUtme}</span>
            {after}
          </dd>
        </div>
      )}
    </dl>
  );
}

export function StepCourse({ data, draft, setDraft, errors }: StepProps) {
  const { t } = useApp();
  const copy = t.check.course;
  const selected = draft.programmeId ? findProgramme(data, draft.programmeId) : undefined;
  const error = fieldError(errors, "course", t);
  return (
    <div className="space-y-4">
      {/* The search icon stretches to the field's height, so a tap anywhere in the field lands on the input or the icon, which focuses it. */}
      <Command
        id="course"
        aria-invalid={!!error}
        filter={(_, search, keywords) => (matchesCourse(search, keywords ?? []) ? 1 : 0)}
        className={cn("rounded-card border **:data-[slot=input-group-addon]:self-stretch", error ? "border-2 border-fail-glyph" : "border-input")}
      >
        {/* 16px keeps iOS Safari from zooming on focus (PRD §6.3). */}
        <CommandInput placeholder={copy.search} aria-label={copy.search} className="min-h-11 text-base" />
        <CommandList label={copy.suggestions} className="max-h-72">
          <CommandEmpty>
            <p>{copy.notCovered}</p>
            <p className="mt-1 flex flex-wrap justify-center gap-x-4">
              <Link href="/sources" className={EMPTY_LINK}>
                {copy.seeCovered}
              </Link>
              <a href="https://ibass.jamb.gov.ng" target="_blank" rel="noreferrer" className={EMPTY_LINK}>
                {copy.ibass}
                <span className="sr-only"> {t.common.opensInNewTab}</span>
              </a>
            </p>
          </CommandEmpty>
          {data.institutions.map((inst) => (
            <CommandGroup key={inst.id} heading={inst.name}>
              {inst.programmes.map((p) => (
                <CommandItem
                  key={p.id}
                  value={p.id}
                  keywords={courseKeywords(p, inst)}
                  onSelect={() => setDraft({ ...draft, programmeId: p.id })}
                  className="min-h-11"
                >
                  <span className="flex-1">{p.name}</span>
                  {!p.requirement && <Badge variant="secondary">{copy.cantTellYet}</Badge>}
                  {draft.programmeId === p.id && <VerdictGlyph status="pass" label={copy.selected} className="size-4" />}
                </CommandItem>
              ))}
            </CommandGroup>
          ))}
        </CommandList>
      </Command>
      {error && <p className="font-semibold text-fail">{error}</p>}
      {selected && (
        <section aria-label={copy.asksFor} className="rounded-card border border-border bg-card p-5">
          <p className="font-medium">
            {selected.programme.name}, {selected.institution.shortName}
          </p>
          <h2 className="mt-3 text-sm font-semibold uppercase tracking-[0.06em] text-muted-foreground">
            <ScrambleText text={copy.asksFor} />
          </h2>
          <div className="mt-2">{selected.programme.requirement ? <Requires requirement={selected.programme.requirement} /> : <p>{copy.noRequirements}</p>}</div>
        </section>
      )}
    </div>
  );
}

export function StepUtme({ data, draft, setDraft, errors }: StepProps) {
  const { t } = useApp();
  const copy = t.check.subjects;
  const req = draft.programmeId ? findProgramme(data, draft.programmeId)?.programme.requirement : undefined;
  const needed = new Set([...(req?.utme.required ?? []), ...(req?.utme.oneOf.flatMap((g) => g.from) ?? [])]);
  const options = SUBJECTS.filter((s) => UTME_SUBJECT_IDS.has(s.id) && s.id !== "english").sort(
    (a, b) => Number(needed.has(b.id)) - Number(needed.has(a.id)),
  );
  const chosen = draft.combination;
  const full = chosen.length === 3;
  // Radix keeps click order; a fourth pick is ignored, as before, so the chip simply stays off.
  const choose = (next: string[]) => next.length <= 3 && setDraft({ ...draft, combination: next });
  const missing = req?.utme.required.filter((s) => s !== "english" && !chosen.includes(s)) ?? [];
  const error = fieldError(errors, "subjects", t);
  const [missingBefore, missingAfter] = splitTemplate(copy.missing, { date: REGISTRATION_CLOSES }, "subjects");

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {formatTemplate(full ? copy.chosenFull : copy.chosen, { n: chosen.length })}
      </p>
      {/* One tab stop for all chips; arrow keys move between them (Radix roving focus). */}
      <ToggleGroup
        type="multiple"
        id="subjects"
        aria-label={copy.label}
        value={chosen}
        onValueChange={choose}
        variant="choice"
        size="touch"
        className="w-full flex-wrap justify-start"
      >
        <span className="inline-flex min-h-11 items-center gap-2 rounded-chip border border-input bg-muted px-4 font-medium">
          English Language <span className="text-xs font-normal text-muted-foreground">{copy.everyone}</span>
        </span>
        {options.map((s) => {
          const on = chosen.includes(s.id);
          return (
            <ToggleGroupItem key={s.id} value={s.id} aria-disabled={!on && full} className={cn("rounded-chip", !on && full && "opacity-50")}>
              {on && <Check aria-hidden className="size-4 animate-in zoom-in-50 duration-(--dur-fast)" />}
              {"utmeName" in s && s.utmeName ? s.utmeName : s.name}
              {needed.has(s.id) && <span className={cn("text-xs font-normal", on ? "text-primary-foreground" : "text-primary")}>{copy.needed}</span>}
            </ToggleGroupItem>
          );
        })}
      </ToggleGroup>
      {error && <p className="font-semibold text-fail">{error}</p>}
      {req && (
        <section aria-live="polite" aria-label={copy.courseNeeds} className="rounded-card border border-border bg-card p-5">
          <h2 className="text-sm font-semibold uppercase tracking-[0.06em] text-muted-foreground">
            <ScrambleText text={copy.courseNeeds} />
          </h2>
          <ul className="mt-2 space-y-2">
            {req.utme.required
              .filter((s) => s !== "english")
              .map((s) => {
                const status = chosen.includes(s) ? "pass" : full ? "fail" : "unknown";
                return (
                  <li key={s} className="flex items-center gap-2">
                    <VerdictGlyph status={status} label={t.check.glyph[status]} className="size-4" />
                    {subjectName(s)}
                  </li>
                );
              })}
            {req.utme.oneOf.map((g, i) => {
              // A required subject never counts towards a group, as in the engine.
              const from = g.from.filter((s) => s !== "english" && !req.utme.required.includes(s));
              const have = from.filter((s) => chosen.includes(s)).length;
              const status = have >= g.pick ? "pass" : full ? "fail" : "unknown";
              return (
                <li key={i} className="flex items-center gap-2">
                  <VerdictGlyph status={status} label={t.check.glyph[status]} className="size-4" />
                  {formatTemplate(copy.groupOf, { pick: g.pick, subjects: from.map(subjectName).join(", ") })}
                </li>
              );
            })}
            {freeChoices(req.utme) > 0 && (
              <li className="flex items-center gap-2">
                <VerdictGlyph status="info" label={copy.yourChoice} className="size-4" />
                {copy.plusAny(freeChoices(req.utme))}
              </li>
            )}
          </ul>
          {full && missing.length > 0 && (
            <p className="mt-3 text-sm">
              {missingBefore}
              {/* The subjects the course needs and the pick leaves out. */}
              <RoughMark kind="underline" tone="fail" multiline>
                {missing.map(subjectName).join(" and ")}
              </RoughMark>
              {missingAfter}
            </p>
          )}
        </section>
      )}
    </div>
  );
}

const EXAMS: Exam[] = ["WAEC", "NECO", "NABTEB"];
const CREDIT_LAST = GRADES.indexOf("C6");

export function StepOlevel({ data, draft, setDraft, errors }: StepProps) {
  const { t } = useApp();
  const copy = t.check.olevel;
  const found = draft.programmeId ? findProgramme(data, draft.programmeId) : undefined;
  const req = found?.programme.requirement;
  const needed = new Map(req?.olevel.required.map((r) => [r.subject, r.minGrade]) ?? []);
  const update = (i: number, grades: Draft["sittings"][number]["grades"], exam = draft.sittings[i].exam) =>
    setDraft({ ...draft, sittings: draft.sittings.map((s, j) => (j === i ? { exam, grades } : s)) });

  const best = new Map<string, number>();
  for (const s of draft.sittings)
    for (const [subject, g] of Object.entries(s.grades))
      if (g && g !== "awaiting") best.set(subject, Math.min(best.get(subject) ?? 99, GRADES.indexOf(g)));
  // The same count the engine makes: a credit the school doesn't count is left out, and named below.
  const counts = req && found ? creditCounter(req.olevel, found.institution) : () => true;
  const notCounted = [...best].filter(([subject, i]) => i <= CREDIT_LAST && !counts(subject)).map(([subject]) => subjectName(subject));
  const progress = req && creditProgress(draft, req.olevel, counts);
  const credits = progress?.credits ?? 0;
  const need = progress?.need;
  // A required subject with no row in any sitting: the count alone would hide it until the result.
  const stillNeeded = (req?.olevel.required ?? []).filter((r) => !draft.sittings.some((s) => Object.hasOwn(s.grades, r.subject))).map((r) => subjectName(r.subject));
  // Each language puts the count where its sentence needs it; {need} is filled first, wherever it sits.
  const [creditsBefore, creditsAfter] = splitTemplate(
    req?.olevel.sittingOptions.every((o) => o.maxSittings === 1) ? copy.creditsOneSitting : copy.credits,
    { need: need ?? "" },
    "credits",
  );

  return (
    <div className="space-y-6">
      {req && need != null && (
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {creditsBefore}
          <span className="font-mono font-semibold text-foreground">{credits}</span>
          {creditsAfter}
          {stillNeeded.length > 0 && <span className="block font-medium text-foreground">{formatTemplate(copy.stillNeeded, { subjects: stillNeeded.join(", ") })}</span>}
          {found && notCounted.length > 0 && (
            <span className="block">{formatTemplate(copy.notCounted, { school: found.institution.shortName, subjects: notCounted.join(", ") })}</span>
          )}
        </p>
      )}
      {draft.sittings.map((sitting, i) => {
        const present = Object.keys(sitting.grades);
        const addable = SUBJECTS.filter((s) => !present.includes(s.id));
        return (
          <section key={i} aria-label={formatTemplate(copy.sitting, { n: i + 1 })} className="rounded-card border border-border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <span id={`exam-${i}`} className="font-medium">
                  {i === 0 ? copy.first : copy.second}
                </span>
                {/* Three boards fit on one row, so one tap beats opening a list. */}
                <ToggleGroup
                  type="single"
                  aria-labelledby={`exam-${i}`}
                  value={sitting.exam}
                  onValueChange={(x) => x && update(i, sitting.grades, x as Exam)}
                  variant="choice"
                  size="touch"
                  spacing={0}
                >
                  {EXAMS.map((x) => (
                    <ToggleGroupItem key={x} value={x}>
                      {x}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </div>
              {i === 1 && (
                <button type="button" onClick={() => setDraft({ ...draft, sittings: draft.sittings.slice(0, 1) })} className="min-h-11 px-2 text-sm font-medium text-primary underline-offset-4 hover:underline">
                  {copy.removeSitting}
                </button>
              )}
            </div>
            <ul className="mt-3 divide-y divide-border">
              {present.map((subject) => {
                const field = `grade-${i}-${subject}`;
                const error = fieldError(errors, field, t);
                const g = sitting.grades[subject];
                const min = needed.get(subject);
                const met = g && g !== "awaiting" && min ? (GRADES.indexOf(g) <= GRADES.indexOf(min) ? "pass" : "fail") : undefined;
                return (
                  <li key={subject} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2">
                    {/* No min-w-0: the name keeps its longest word, so on a narrow phone the controls wrap below it instead of covering it. */}
                    <span className="grow">
                      {subjectName(subject)}
                      {min && <span className="block text-xs text-muted-foreground">{formatTemplate(copy.needs, { grade: min })}</span>}
                      {error && (
                        <span id={`${field}-error`} className="block text-sm font-semibold text-fail">
                          {error}
                        </span>
                      )}
                    </span>
                    <span className="ml-auto flex items-center gap-3">
                      {/* Holds the pass mark's place, so picking a grade doesn't reflow the row. */}
                      {min && <span className="flex size-4">{met && <VerdictGlyph status={met} label={t.check.glyph[met]} className="size-4" />}</span>}
                      <GradePicker id={field} subject={subject} value={g} invalid={!!error} onChange={(grade) => update(i, { ...sitting.grades, [subject]: grade })} />
                      <button
                        type="button"
                        aria-label={formatTemplate(copy.remove, { subject: subjectName(subject) })}
                        onClick={() => update(i, Object.fromEntries(Object.entries(sitting.grades).filter(([s]) => s !== subject)))}
                        className="inline-flex size-11 items-center justify-center rounded-control text-muted-foreground transition-colors duration-(--dur-fast) hover:bg-foreground/5 hover:text-foreground"
                      >
                        <X aria-hidden className="size-4" />
                      </button>
                    </span>
                  </li>
                );
              })}
            </ul>
            <label className="mt-3 flex flex-wrap items-center gap-2 text-sm font-medium">
              <Plus aria-hidden className="size-4" /> {copy.add}
              <select
                value=""
                onChange={(e) => e.target.value && update(i, { ...sitting.grades, [e.target.value]: undefined })}
                className="min-h-11 max-w-full flex-1 rounded-control border border-input bg-card px-3 font-normal"
              >
                <option value="">{copy.choose}</option>
                {addable.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          </section>
        );
      })}
      {fieldError(errors, "olevel", t) && <p className="font-semibold text-fail">{fieldError(errors, "olevel", t)}</p>}
      {draft.sittings.length === 1 && (
        <button
          type="button"
          onClick={() => setDraft({ ...draft, sittings: [...draft.sittings, { exam: "NECO", grades: {} }] })}
          className="inline-flex min-h-11 items-center gap-2 rounded-control border border-dashed border-input px-4 font-medium text-primary transition-colors duration-(--dur-fast) hover:border-primary hover:bg-accent"
        >
          <Plus aria-hidden className="size-4" /> {copy.addSitting}
        </button>
      )}
    </div>
  );
}

export function StepScore({ draft, setDraft, errors }: StepProps) {
  const { t } = useApp();
  const copy = t.check.score;
  const error = fieldError(errors, "score", t);
  const option = (value: Draft["scoreStatus"], title: string, hint: string) => (
    <label
      htmlFor={`score-${value}`}
      className={cn(
        "flex min-h-16 cursor-pointer items-start gap-3 rounded-card border p-5 transition-[background-color,border-color] duration-(--dur-fast) ease-out",
        draft.scoreStatus === value ? "border-primary bg-accent" : "border-input bg-card hover:border-primary/60 hover:bg-accent/50",
      )}
    >
      <RadioGroupItem id={`score-${value}`} value={value} className="mt-1 size-5" />
      <span>
        <span className="block font-medium">{title}</span>
        <span className="block text-sm text-muted-foreground">{hint}</span>
      </span>
    </label>
  );
  return (
    <div className="space-y-3">
      <RadioGroup aria-label={t.check.questions.score} value={draft.scoreStatus} onValueChange={(v) => setDraft({ ...draft, scoreStatus: v as Draft["scoreStatus"] })} className="gap-3">
        {option("planned", copy.notYet, copy.notYetHint)}
        {option("written", copy.yes, copy.yesHint)}
      </RadioGroup>
      {draft.scoreStatus === "written" && (
        <div>
          <label htmlFor="score" className="font-medium">
            {copy.label}
          </label>
          <input
            id="score"
            inputMode="numeric"
            autoComplete="off"
            value={draft.score}
            aria-invalid={!!error}
            aria-describedby={error ? "score-error" : undefined}
            onChange={(e) => setDraft({ ...draft, score: e.target.value.replace(/[^\d]/g, "").slice(0, 3) })}
            className={cn(
              "mt-1 block min-h-11 w-32 rounded-control border bg-card px-3 font-mono tabular-nums transition-[border-color] duration-(--dur-fast) ease-out",
              error ? "border-2 border-fail-glyph" : "border-input",
            )}
          />
          {error && (
            <p id="score-error" className="mt-1 font-semibold text-fail">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
