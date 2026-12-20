"use client";

import { ArrowLeft, ListChecks, MessageSquareText } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ProfileSchema } from "@/contracts";
import { useApp } from "@/components/providers";
import { ErrorState } from "@/components/site/error-state";
import { RoughMark } from "@/components/site/rough-mark";
import { ScrambleText } from "@/components/site/scramble-text";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import type { Dataset } from "@/engine";
import { formatTemplate, type Dictionary } from "@/i18n";
import { findProgramme, subjectName } from "@/lib/catalog";
import { decodeShare, encodeShare } from "@/lib/share";
import { cn } from "@/lib/utils";
import type { ProfileDraft } from "@/server/parse/draft";
import {
  draftFromParse,
  emptyDraft,
  entryStepAfterParse,
  errorText,
  firstOpenStep,
  foundNoCourse,
  fromProfile,
  namesTwoExams,
  provenance,
  reviewValues,
  STEPS,
  toProfile,
  validateStep,
  warningText,
  withDefaultRows,
  type Draft,
  type StepError,
} from "./draft";
import { EXAMPLE_MESSAGES } from "./examples";
import { preloadGradeSheet } from "./grade-picker";
import { StepCourse, StepOlevel, StepScore, StepUtme } from "./steps";
import { DRAFT_KEY, EXAMPLE_MESSAGE as EXAMPLE, readSession, TEXT_HANDOFF_KEY, writeSession } from "./text-handoff";

type View = { mode: "start" | "text" | "steps"; step: number };
type ParseInfo = { provider: string; unresolved: string[]; warnings: string[] };
// Words are looked up when shown, so a language switch rewords an error already on screen. `server`: the server's own
// message for a code without words here.
type ReadError = { key: keyof Dictionary["check"]["read"]["errors"]; seconds?: string; server?: string; tone?: "risk"; retry?: boolean; retryAfter?: number };

// The question for each step, 1 to 5.
const QUESTIONS = ["course", "subjects", "olevel", "score", "review"] as const;
const MAX_TEXT = 1000;
// Who read the message, by /api/parse provider name. The result itself always comes from the engine (ADR 0001).
// SeatDey's own reader ("rules") is named in the dictionary.
const READERS = new Map([
  ["gemini", "Google Gemini"],
  ["google", "Google Gemini"],
  ["groq", "Groq"],
]);

const quoted = (items: string[]) => items.map((u) => `“${u}”`).join(", ");

function savedDraft(): Draft | undefined {
  try {
    const d = JSON.parse(readSession(DRAFT_KEY) ?? "null") as Draft | null;
    return d && Array.isArray(d.combination) && Array.isArray(d.sittings) && d.sittings.length > 0 && typeof d.score === "string" ? d : undefined;
  } catch {
    return undefined;
  }
}

function viewFromUrl(url: URL): View {
  if (url.searchParams.get("mode") === "text") return { mode: "text", step: 0 };
  const step = Number(url.searchParams.get("step"));
  return step >= 1 && step <= STEPS ? { mode: "steps", step } : { mode: "start", step: 0 };
}

export function CheckFlow({ data }: { data: Dataset }) {
  // The URL (step, mode, and a profile in the fragment when editing) is only known in the browser. On a client-side
  // navigation Next writes the new URL to history during commit, after this first render, so a render-time read
  // (useSyncExternalStore) sees the previous page's address. Read it once, after commit, in a layout effect.
  const [href, setHref] = useState<string | null>(null);
  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one read of a value that only exists after commit
    setHref(window.location.href);
  }, []);
  if (href === null)
    return (
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-8 sm:px-6 sm:py-12" aria-busy="true">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-40 w-full rounded-card" />
      </div>
    );
  return <Flow data={data} initialHref={href} />;
}

function Flow({ data, initialHref }: { data: Dataset; initialHref: string }) {
  const router = useRouter();
  const { t } = useApp();
  const copy = t.check.flow;
  const [initial] = useState(() => {
    const url = new URL(initialHref);
    return { view: viewFromUrl(url), fragment: decodeShare(url.hash) };
  });
  const [draft, setDraft] = useState<Draft>(() => (initial.fragment ? fromProfile(initial.fragment.profile) : (savedDraft() ?? emptyDraft())));
  // Answers survive Back and refresh. sessionStorage ends with the tab, so a shared phone doesn't keep them.
  useEffect(() => {
    writeSession(DRAFT_KEY, JSON.stringify(draft));
  }, [draft]);
  // A result's "Change" link carries the profile in the #fragment, which matches no element, so Next keeps the result
  // page's scroll position and the question opens off screen. Block body: newer Chrome returns a Promise from scrollTo.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);
  const [view, setView] = useState<View>(initial.view);
  const [errors, setErrors] = useState<StepError[]>([]);
  const [reviewSeen, setReviewSeen] = useState(!!initial.fragment);
  const [parseInfo, setParseInfo] = useState<ParseInfo | null>(null);
  // The draft as the message was read, so the review can tell read answers from the candidate's own.
  const [parsedDraft, setParsedDraft] = useState<Draft | null>(null);
  const [message, setMessage] = useState("");
  const [timedOut, setTimedOut] = useState(false);
  const [dir, setDir] = useState<"forward" | "back">("forward");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPop = () => {
      setDir("back");
      setView(viewFromUrl(new URL(window.location.href)));
      setErrors([]);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const step = view.mode === "steps" ? Math.min(view.step, firstOpenStep(draft)) : 0;
  // Move focus to the new question only after a step change; on first load the skip link and top bar come first.
  const moved = useRef(false);
  useEffect(() => {
    if (moved.current) headingRef.current?.focus();
    moved.current = true;
  }, [view.mode, step]);

  // Step by step keeps working if the data drops: while online, hold the result page and the phone grade sheet.
  // Again on each step, because a prefetched page goes stale after five minutes.
  useEffect(() => {
    if (!navigator.onLine) return;
    router.prefetch("/r");
    preloadGradeSheet();
  }, [router, step]);

  function navigate(next: View) {
    const query = next.mode === "text" ? "?mode=text" : next.mode === "steps" ? `?step=${next.step}` : "";
    // An updater, not the draft in scope: a read message sets its draft just before it navigates here.
    if (next.mode === "steps" && next.step === 3)
      setDraft((d) => {
        const required = d.programmeId ? (findProgramme(data, d.programmeId)?.programme.requirement?.olevel.required ?? []) : [];
        return withDefaultRows(d, required.map((r) => r.subject));
      });
    window.history.pushState(null, "", `/check${query}`);
    if (next.step === STEPS) setReviewSeen(true);
    setDir(next.mode === "steps" && next.step < step ? "back" : "forward");
    setView(next);
    setErrors([]);
    window.scrollTo({ top: 0 });
  }

  function onContinue() {
    const errs = validateStep(step, draft);
    if (errs.length) {
      setErrors(errs);
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    navigate({ mode: "steps", step: reviewSeen && firstOpenStep(draft) === STEPS ? STEPS : step + 1 });
  }

  function onSubmit() {
    const parsed = ProfileSchema.safeParse(toProfile(draft));
    if (!parsed.success) {
      setErrors([{ field: "review" }]);
      return;
    }
    router.push(`/r#${encodeShare({ v: 1, dataVersion: data.dataVersion, profile: parsed.data })}`);
  }

  function onParsed(result: { profile: ProfileDraft } & ParseInfo, text: string) {
    const d = draftFromParse(result.profile, result.warnings);
    setDraft(d);
    setParsedDraft(d);
    setMessage(text);
    setParseInfo({ provider: result.provider, unresolved: result.unresolved, warnings: result.warnings });
    navigate({ mode: "steps", step: entryStepAfterParse(result.warnings, d) });
  }

  function onTimeout(text: string) {
    setMessage(text);
    setTimedOut(true);
    navigate({ mode: "steps", step: 1 });
  }

  if (view.mode === "start") return <Start headingRef={headingRef} onSteps={() => navigate({ mode: "steps", step: 1 })} onText={() => navigate({ mode: "text", step: 0 })} />;
  if (view.mode === "text") return <TextMode headingRef={headingRef} onParsed={onParsed} onTimeout={onTimeout} onSteps={() => navigate({ mode: "steps", step: 1 })} />;

  const found = draft.programmeId ? findProgramme(data, draft.programmeId) : undefined;
  const props = { data, draft, setDraft, errors };
  const twoExams = !!parseInfo && namesTwoExams(parseInfo.warnings);
  const entry = parseInfo && parsedDraft ? entryStepAfterParse(parseInfo.warnings, parsedDraft) : 0;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" onClick={() => window.history.back()} className="-ml-3 px-3">
          <ArrowLeft aria-hidden /> {copy.back}
        </Button>
        <span className="font-mono text-xs tabular-nums text-muted-foreground">{formatTemplate(copy.stepOf, { step, total: STEPS })}</span>
      </div>
      <Progress value={(step / STEPS) * 100} aria-hidden className="mt-2" />

      <h1 ref={headingRef} tabIndex={-1} className="mt-6 text-title outline-none sm:text-[1.75rem]">
        {/* Keyed by step: each question is a new heading. */}
        <ScrambleText
          key={step}
          parts={
            step === STEPS && parseInfo
              ? [{ text: copy.reviewTitle.before }, { text: copy.reviewTitle.marked, mark: { kind: "underline", tone: "primary", delayMs: 200 } }]
              : [{ text: t.check.questions[QUESTIONS[step - 1]] }]
          }
        />
      </h1>

      {timedOut && step < STEPS && <p className="mt-3 rounded-inset border border-risk-glyph/45 bg-risk-bg p-3 text-sm text-risk">{copy.timedOut}</p>}
      {/* The draft keeps the hold after a reload, when what the reader said is gone. */}
      {step === 3 && (twoExams || draft.examsToSplit) && (
        <Alert id="sittings" variant="risk" role="note" className="mt-3">
          <AlertDescription>
            <p>
              {copy.twoExams.before}
              {/* Inline (multiline) so the full stop after it can't wrap to a line of its own; nowrap keeps one circle. */}
              <RoughMark kind="circle" tone="risk" delayMs={300} multiline className="whitespace-nowrap">
                {copy.twoExams.marked}
              </RoughMark>
              {copy.twoExams.after}
            </p>
            {draft.examsToSplit && (
              <Button
                type="button"
                variant="outline"
                size="touch"
                onClick={() => {
                  setDraft({ ...draft, examsToSplit: false });
                  setErrors((errs) => errs.filter((e) => e.field !== "sittings"));
                }}
              >
                {copy.twoExams.oneSitting}
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}
      {parseInfo && parsedDraft && step === entry && step < STEPS && (
        <ReadNotice
          // On step 3 the prompt above already says the message names two exams.
          warnings={parseInfo.warnings.filter((w) => !(step === 3 && namesTwoExams([w])))}
          unresolved={parseInfo.unresolved}
          noCourse={foundNoCourse(parseInfo.warnings, parsedDraft)}
        />
      )}
      {message && (
        // Open wherever answers must be checked against what was typed: the review, and the split into sittings.
        <details open={!!parseInfo && (step === STEPS || (step === 3 && twoExams))} className="mt-3 rounded-card border bg-card px-4 py-1 text-sm">
          <summary className="min-h-11 cursor-pointer content-center font-medium">{copy.yourMessage}</summary>
          <blockquote className="mb-3 mt-1 whitespace-pre-wrap rounded-inset bg-background p-3">{message}</blockquote>
        </details>
      )}

      {errors.length > 0 && (
        <Alert ref={summaryRef} tabIndex={-1} variant="fail" className="mt-4 outline-none">
          <AlertTitle>{copy.problem}</AlertTitle>
          <AlertDescription>
            <ul className="mt-1 list-disc pl-5">
              {errors.map((e) => (
                <li key={e.field}>
                  <a href={`#${e.field}`} className="font-medium underline underline-offset-4">
                    {errorText(e.field, t.check.errors)}
                  </a>
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {/* Direction-aware slide tells the candidate whether they moved on or went back (PRD §6.6 #4). */}
      {/* The scroll margin lets a focused field on a phone scroll clear of the sticky button below. */}
      <div
        key={step}
        className={cn(
          "mt-6 animate-in fade-in duration-(--dur-base) ease-out max-sm:**:scroll-mb-24",
          dir === "forward" ? "slide-in-from-right-2" : "slide-in-from-left-2",
        )}
      >
        {step === 1 && <StepCourse {...props} />}
        {step === 2 && <StepUtme {...props} />}
        {step === 3 && <StepOlevel {...props} />}
        {step === 4 && <StepScore {...props} />}
        {step === STEPS && (
          <Review
            draft={draft}
            parsed={parsedDraft}
            course={found ? `${found.programme.name}, ${found.institution.shortName}` : t.check.review.notChosen}
            parseInfo={parseInfo}
            onChange={(s) => navigate({ mode: "steps", step: s })}
          />
        )}
      </div>

      <div className="sticky bottom-0 z-20 -mx-4 mt-8 border-t border-border bg-background px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0">
        <Button size="cta" onClick={step === STEPS ? onSubmit : onContinue} className="w-full sm:w-auto">
          {step === STEPS ? copy.submit : copy.continue}
        </Button>
      </div>
    </div>
  );
}

function Start({ headingRef, onSteps, onText }: { headingRef: React.RefObject<HTMLHeadingElement | null>; onSteps: () => void; onText: () => void }) {
  const copy = useApp().t.check.start;
  const card =
    "flex min-h-[72px] w-full items-start gap-4 rounded-card border border-input bg-card p-5 text-left transition-[background-color,border-color,transform] duration-(--dur-fast) ease-out hover:border-primary hover:bg-accent active:scale-[0.99]";
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 ref={headingRef} tabIndex={-1} className="text-title outline-none sm:text-[1.75rem]">
        <ScrambleText text={copy.title} />
      </h1>
      <div className="mt-6 space-y-3">
        <button type="button" onClick={onText} className={cn(card, "border-2 border-primary")}>
          <MessageSquareText aria-hidden className="mt-0.5 size-6 shrink-0 text-primary" />
          <span>
            <span className="flex flex-wrap items-center gap-2 font-medium">
              {copy.text} <Badge variant="primary">{copy.fastest}</Badge>
            </span>
            <span className="mt-1 block text-muted-foreground">{copy.textHint}</span>
          </span>
        </button>
        <button type="button" onClick={onSteps} className={card}>
          <ListChecks aria-hidden className="mt-0.5 size-6 shrink-0 text-primary" />
          <span>
            <span className="block font-medium">{copy.steps}</span>
            <span className="mt-1 block text-muted-foreground">{copy.stepsHint}</span>
          </span>
        </button>
      </div>
      <h2 className="mt-8 text-subheading">
        <ScrambleText text={copy.needTitle} />
      </h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
        <li>{copy.needSubjects}</li>
        <li>{copy.needGrades}</li>
        <li>{copy.needScore}</li>
      </ul>
      <p className="mt-6 text-sm">
        {copy.privacy.before}
        <RoughMark kind="underline" tone="primary" delayMs={200}>
          {copy.privacy.marked}
        </RoughMark>
        {copy.privacy.after}
      </p>
    </div>
  );
}

function TextMode({
  headingRef,
  onParsed,
  onTimeout,
  onSteps,
}: {
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  onParsed: (r: { profile: ProfileDraft } & ParseInfo, text: string) => void;
  onTimeout: (text: string) => void;
  onSteps: () => void;
}) {
  const { t } = useApp();
  const copy = t.check.text;
  const [handoff] = useState(() => readSession(TEXT_HANDOFF_KEY));
  const [text, setText] = useState(handoff ?? "");
  const [state, setState] = useState<"idle" | "reading" | "slow">("idle");
  const [error, setError] = useState<ReadError | null>(null);
  const labels: Record<string, string | undefined> = copy.exampleLabels;

  async function read(message = text) {
    setError(null);
    if (!message.trim()) return setError({ key: "empty" });
    if (!navigator.onLine) return setError({ key: "offline", retry: true });
    setState("reading");
    const controller = new AbortController();
    const slow = setTimeout(() => setState("slow"), 6000);
    const abort = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch("/api/parse", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: message }),
        signal: controller.signal,
      });
      const body = await res.json().catch(() => null);
      if (res.ok && body?.profile) return onParsed(body, message);
      if (res.status === 429) {
        const after = res.headers.get("retry-after");
        setError({
          ...(after ? { key: "rateLimited", seconds: after } : { key: "rateLimitedSoon" }),
          tone: "risk",
          retry: true,
          retryAfter: Number(after) || 0,
        });
      } else if (res.status === 422) {
        // Reading the same text again finds nothing again, so this one offers no retry.
        setError({ key: "unreadable" });
      } else {
        const code = body?.error?.code;
        setError({
          ...(code === "TOO_LARGE" || code === "INTERNAL" ? { key: code } : { key: "failed", server: body?.error?.message }),
          retry: body?.error?.retryable !== false,
        });
      }
    } catch {
      if (controller.signal.aborted) return onTimeout(message);
      setError({ key: "network", retry: true });
    } finally {
      clearTimeout(slow);
      clearTimeout(abort);
      setState("idle");
    }
  }

  // A message typed on the landing page is read straight away: the visitor already pressed the button there.
  const started = useRef(false);
  useEffect(() => {
    if (!handoff || started.current) return;
    started.current = true;
    writeSession(TEXT_HANDOFF_KEY, null);
    void read(handoff);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once, for the handed-off message only
  }, [handoff]);

  // Errors a retry can fix (network, server, rate limit) say nothing about the text, so only the others mark it.
  const textInvalid = !!error && !error.retry;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 ref={headingRef} tabIndex={-1} className="text-title outline-none sm:text-[1.75rem]">
        <ScrambleText text={copy.title} />
      </h1>
      <p className="mt-3 rounded-inset border border-risk-glyph/45 bg-risk-bg p-3 text-sm text-risk">{copy.privacy}</p>
      <label htmlFor="message" className="mt-6 block font-medium">
        {copy.label}
      </label>
      <p id="message-hint" className="text-sm text-muted-foreground">
        {copy.example} <span lang="pcm">{EXAMPLE}</span>
      </p>
      <textarea
        id="message"
        value={text}
        maxLength={MAX_TEXT}
        aria-describedby="message-hint message-count"
        aria-invalid={textInvalid}
        onChange={(e) => setText(e.target.value)}
        rows={6}
        className={cn(
          "mt-2 block w-full rounded-inset border bg-card p-3 leading-relaxed transition-[border-color] duration-(--dur-fast) ease-out",
          textInvalid ? "border-2 border-fail-glyph" : "border-input",
        )}
      />
      <div className="mt-1 flex items-center justify-between text-sm text-muted-foreground">
        <button type="button" onClick={() => setText(EXAMPLE)} className="min-h-11 font-medium text-primary underline-offset-4 hover:underline">
          {copy.useExample}
        </button>
        <span id="message-count" className="font-mono tabular-nums">
          {text.length}/{MAX_TEXT}
        </span>
      </div>
      <p id="more-examples" className="mt-2 text-sm text-muted-foreground">
        {copy.moreExamples}
      </p>
      <div role="group" aria-labelledby="more-examples" className="mt-2 flex flex-wrap gap-2">
        {EXAMPLE_MESSAGES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setText(m.text)}
            className="inline-flex min-h-11 items-center rounded-chip border border-input bg-card px-3.5 text-sm font-medium transition-[background-color,border-color,transform] duration-(--dur-fast) ease-out hover:border-primary hover:bg-accent active:scale-[0.97]"
          >
            {labels[m.id] ?? m.label}
          </button>
        ))}
      </div>
      {error && (
        <div className="mt-4">
          <ErrorState
            tone={error.tone}
            title={t.check.read.errorTitle}
            message={error.server ?? formatTemplate(t.check.read.errors[error.key], { seconds: error.seconds ?? "" })}
            onRetry={error.retry ? () => void read() : undefined}
            retryAfterSeconds={error.retryAfter}
            fallback={
              <Button variant="link" onClick={onSteps} className="px-1">
                {t.check.start.steps}
              </Button>
            }
          />
        </div>
      )}
      <p role="status" className="mt-3 min-h-6 text-sm">
        {state === "reading" && t.check.read.reading}
        {state === "slow" && (
          <>
            {t.check.read.still}{" "}
            <button type="button" onClick={onSteps} className="font-medium text-primary underline underline-offset-4">
              {t.check.read.slowSteps}
            </button>
          </>
        )}
      </p>
      <Button size="cta" onClick={() => read()} disabled={state !== "idle"} aria-busy={state !== "idle"} className="mt-2 w-full disabled:opacity-80 sm:w-auto">
        {state !== "idle" && <Spinner aria-hidden className="size-5" />}
        {state === "idle" ? t.check.read.submit : t.check.read.busy}
      </Button>
      <p className="mt-6 text-sm text-muted-foreground">
        {copy.preferLists}{" "}
        <button type="button" onClick={onSteps} className="font-medium text-primary underline underline-offset-4">
          {t.check.start.steps}
        </button>
      </p>
    </div>
  );
}

function Review({
  draft,
  parsed,
  course,
  parseInfo,
  onChange,
}: {
  draft: Draft;
  parsed: Draft | null;
  course: string;
  parseInfo: ParseInfo | null;
  onChange: (step: number) => void;
}) {
  const { t } = useApp();
  const copy = t.check.review;
  const now = reviewValues(draft);
  const read = parseInfo && parsed ? reviewValues(parsed) : undefined;
  const rows: [string, React.ReactNode, number, keyof typeof now][] = [
    [copy.course, course, 1, "course"],
    [copy.subjects, ["English Language", ...draft.combination.map(subjectName)].join(", "), 2, "subjects"],
    [
      copy.olevel,
      draft.sittings.map((s, i) => (
        <span key={i} className="block">
          {s.exam}:{" "}
          {Object.entries(s.grades).map(([subject, g]) => (
            <span key={subject} className="mr-2 inline-block whitespace-nowrap">
              {subjectName(subject)} <span className="font-mono font-semibold">{g === "awaiting" ? copy.awaiting : g}</span>
            </span>
          ))}
        </span>
      )),
      3,
      "olevel",
    ],
    [copy.score, draft.scoreStatus === "written" ? <span className="font-mono font-semibold">{draft.score}</span> : copy.notProvided, 4, "score"],
  ];
  return (
    <div className="space-y-4">
      {parseInfo?.warnings.length ? (
        <Alert variant="risk" role="note">
          <AlertTitle>{copy.checkThis}</AlertTitle>
          <AlertDescription>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {parseInfo.warnings.map((w, i) => (
                <li key={i}>{warningText(w, t.check.warnings)}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      ) : null}
      {parseInfo?.unresolved.length ? (
        <Alert variant="risk" role="note">
          <AlertTitle>{copy.unreadTitle}</AlertTitle>
          <AlertDescription>{formatTemplate(copy.unread, { items: quoted(parseInfo.unresolved) })}</AlertDescription>
        </Alert>
      ) : null}
      {parseInfo && (
        <div className="text-sm text-muted-foreground">
          <p>{formatTemplate(copy.readBy, { reader: parseInfo.provider === "rules" ? copy.rulesReader : (READERS.get(parseInfo.provider) ?? parseInfo.provider) })}</p>
          <p>{copy.notAi}</p>
        </div>
      )}
      <dl className="divide-y divide-border rounded-card border bg-card px-5">
        {rows.map(([label, value, s, key]) => {
          const tag = read && provenance(read[key], now[key]);
          return (
            <div key={key} className="flex items-start justify-between gap-3 py-3">
              <div className="min-w-0">
                <dt className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                  {label}
                  {/* A highlighter over what was read: the answers to check against the message first. */}
                  {tag === "read" ? (
                    <Badge variant="muted" className="text-foreground">
                      <RoughMark kind="highlight" tone="primary" delayMs={150 * s}>
                        {copy.tags.read}
                      </RoughMark>
                    </Badge>
                  ) : (
                    tag && <Badge variant="muted">{copy.tags[tag]}</Badge>
                  )}
                </dt>
                <dd className="mt-1 break-words">{value}</dd>
              </div>
              <button type="button" onClick={() => onChange(s)} className="inline-flex min-h-11 shrink-0 items-center px-1 text-sm font-medium text-primary underline-offset-4 hover:underline">
                {copy.change}
                <span className="sr-only"> {label.toLowerCase()}</span>
              </button>
            </div>
          );
        })}
      </dl>
      <p className="text-sm text-muted-foreground">{copy.local}</p>
    </div>
  );
}

/** What a read message left open, on the step the flow opened at. The review lists the warnings and unread parts again. */
function ReadNotice({ warnings, unresolved, noCourse }: { warnings: string[]; unresolved: string[]; noCourse: boolean }) {
  const { t } = useApp();
  const copy = t.check.review;
  if (!warnings.length && !unresolved.length && !noCourse) return null;
  return (
    <Alert variant="risk" role="note" className="mt-3">
      <AlertTitle>{copy.checkThis}</AlertTitle>
      <AlertDescription>
        <ul className="mt-1 list-disc space-y-1 pl-5">
          {warnings.map((w, i) => (
            <li key={i}>{warningText(w, t.check.warnings)}</li>
          ))}
          {unresolved.length > 0 && <li>{formatTemplate(copy.unreadShort, { items: quoted(unresolved) })}</li>}
          {noCourse && (
            <li>
              {copy.noCourse.before}
              <Link href="/sources">{copy.noCourse.link}</Link>
              {copy.noCourse.orIbass}
              <a href="https://ibass.jamb.gov.ng" target="_blank" rel="noreferrer">
                {copy.noCourse.ibass}
                <span className="sr-only"> {t.common.opensInNewTab}</span>
              </a>
              {copy.noCourse.after}
            </li>
          )}
        </ul>
      </AlertDescription>
    </Alert>
  );
}
