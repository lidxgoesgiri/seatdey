"use client";

import { ArrowLeft, ListChecks, MessageSquareText } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ProfileSchema } from "@/contracts";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import type { Dataset } from "@/engine";
import { findProgramme, subjectName } from "@/lib/catalog";
import { decodeShare, encodeShare } from "@/lib/share";
import { cn } from "@/lib/utils";
import type { ProfileDraft } from "@/server/parse/draft";
import { emptyDraft, firstOpenStep, fromProfile, STEPS, toProfile, validateStep, withDefaultRows, type Draft, type GradeOrAwaiting, type StepError } from "./draft";
import { StepCourse, StepOlevel, StepScore, StepUtme } from "./steps";
import { DRAFT_KEY, EXAMPLE_MESSAGE as EXAMPLE, readSession, TEXT_HANDOFF_KEY, writeSession } from "./text-handoff";

type View = { mode: "start" | "text" | "steps"; step: number };
type ParseInfo = { provider: string; unresolved: string[]; warnings: string[] };

const QUESTIONS = ["", "What do you want to study?", "Which UTME subjects will you write?", "What are your O'level grades?", "Have you written UTME yet?", "Check your answers"];
const MAX_TEXT = 1000;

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

function draftFromParse(p: ProfileDraft): Draft {
  const grades: Record<string, GradeOrAwaiting | undefined> = Object.fromEntries(p.olevel.grades.map((g) => [g.subject, g.grade]));
  for (const s of p.olevel.awaiting) grades[s] = "awaiting";
  return {
    programmeId: p.target.programmeId,
    combination: p.utme.combination.filter((s) => s !== "english").slice(0, 3),
    sittings: [{ exam: p.olevel.exam ?? "WAEC", grades }],
    scoreStatus: p.utme.score !== undefined ? "written" : p.utme.status,
    score: p.utme.score?.toString() ?? "",
  };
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
      <div className="mx-auto max-w-[680px] space-y-4 px-4 py-10" aria-busy="true">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    );
  return <Flow data={data} initialHref={href} />;
}

function Flow({ data, initialHref }: { data: Dataset; initialHref: string }) {
  const router = useRouter();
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
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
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

  function navigate(next: View) {
    const query = next.mode === "text" ? "?mode=text" : next.mode === "steps" ? `?step=${next.step}` : "";
    if (next.mode === "steps" && next.step === 3) {
      const required = draft.programmeId ? findProgramme(data, draft.programmeId)?.programme.requirement?.olevel.required ?? [] : [];
      setDraft(withDefaultRows(draft, required.map((r) => r.subject)));
    }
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
      setErrors([{ field: "review", message: "Something is missing. Check each answer." }]);
      return;
    }
    router.push(`/r#${encodeShare({ v: 1, dataVersion: data.dataVersion, profile: parsed.data })}`);
  }

  function onParsed(result: { profile: ProfileDraft } & ParseInfo, text: string) {
    const d = draftFromParse(result.profile);
    setDraft(d);
    setMessage(text);
    setParseInfo({ provider: result.provider, unresolved: result.unresolved, warnings: result.warnings });
    navigate({ mode: "steps", step: firstOpenStep(d) });
  }

  function onTimeout(text: string) {
    setMessage(text);
    setNotice("This is taking too long, so we've opened the form. Your message is below for reference.");
    navigate({ mode: "steps", step: 1 });
  }

  if (view.mode === "start") return <Start headingRef={headingRef} onSteps={() => navigate({ mode: "steps", step: 1 })} onText={() => navigate({ mode: "text", step: 0 })} />;
  if (view.mode === "text") return <TextMode headingRef={headingRef} onParsed={onParsed} onTimeout={onTimeout} onSteps={() => navigate({ mode: "steps", step: 1 })} />;

  const found = draft.programmeId ? findProgramme(data, draft.programmeId) : undefined;
  const props = { data, draft, setDraft, errors };

  return (
    <div className="mx-auto max-w-[680px] px-4 pb-6 pt-4 sm:px-6">
      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={() => window.history.back()} className="inline-flex min-h-11 items-center gap-1 rounded-lg pr-2 font-semibold text-primary">
          <ArrowLeft aria-hidden className="size-4" /> Back
        </button>
        <span className="text-sm text-muted-foreground">
          Step {step} of {STEPS}
        </span>
      </div>
      <Progress value={(step / STEPS) * 100} aria-hidden className="mt-2 h-1.5" />

      <h1 ref={headingRef} tabIndex={-1} className="mt-6 text-title outline-none">
        {step === STEPS && parseInfo ? "Check what we understood" : QUESTIONS[step]}
      </h1>

      {notice && step < STEPS && <p className="mt-3 rounded-lg bg-risk-bg p-3 text-sm text-risk">{notice}</p>}
      {message && (
        <details className="mt-3 rounded-lg border border-border bg-card p-3 text-sm">
          <summary className="min-h-11 cursor-pointer content-center font-semibold">Your message</summary>
          <p className="mt-2 whitespace-pre-wrap">{message}</p>
        </details>
      )}

      {errors.length > 0 && (
        <div ref={summaryRef} tabIndex={-1} role="alert" className="mt-4 rounded-xl border-2 border-fail-glyph bg-fail-bg p-4 outline-none">
          <p className="font-semibold text-fail">There is a problem</p>
          <ul className="mt-2 list-disc pl-5">
            {errors.map((e) => (
              <li key={e.field}>
                <a href={`#${e.field}`} className="font-semibold text-fail underline underline-offset-4">
                  {e.message}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Direction-aware slide tells the candidate whether they moved on or went back (PRD §6.6 #4). */}
      <div
        key={step}
        className={cn("mt-6 animate-in fade-in", dir === "forward" ? "slide-in-from-right-4" : "slide-in-from-left-4")}
        style={{ animationDuration: "var(--dur-base)" }}
      >
        {step === 1 && <StepCourse {...props} />}
        {step === 2 && <StepUtme {...props} />}
        {step === 3 && <StepOlevel {...props} />}
        {step === 4 && <StepScore {...props} />}
        {step === STEPS && (
          <Review draft={draft} course={found ? `${found.programme.name}, ${found.institution.shortName}` : "Not chosen"} parseInfo={parseInfo} onChange={(s) => navigate({ mode: "steps", step: s })} />
        )}
      </div>

      <div className="sticky bottom-0 -mx-4 mt-8 border-t border-border bg-background px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0">
        <Button size="cta" onClick={step === STEPS ? onSubmit : onContinue} className="w-full sm:w-auto">
          {step === STEPS ? "Check my course" : "Continue"}
        </Button>
      </div>
    </div>
  );
}

function Start({ headingRef, onSteps, onText }: { headingRef: React.RefObject<HTMLHeadingElement | null>; onSteps: () => void; onText: () => void }) {
  const card =
    "flex min-h-[72px] w-full items-start gap-4 rounded-xl border border-input bg-card p-4 text-left transition-[background-color,border-color,box-shadow,transform] duration-(--dur-fast) hover:-translate-y-0.5 hover:border-primary hover:bg-accent hover:shadow-md active:translate-y-0 active:scale-[0.99]";
  return (
    <div className="mx-auto max-w-[680px] px-4 py-10 sm:px-6">
      <h1 ref={headingRef} tabIndex={-1} className="text-title outline-none">
        How do you want to start?
      </h1>
      <div className="mt-6 space-y-3">
        <button type="button" onClick={onText} className={cn(card, "border-2 border-primary")}>
          <MessageSquareText aria-hidden className="mt-0.5 size-6 shrink-0 text-primary" />
          <span>
            <span className="flex flex-wrap items-center gap-2 font-semibold">
              Type it in English or Pidgin <span className="rounded-full bg-accent px-2 py-0.5 text-xs text-accent-foreground">Fastest</span>
            </span>
            <span className="block text-muted-foreground">One message with your grades and course. We fill the form, you check it. Needs internet.</span>
          </span>
        </button>
        <button type="button" onClick={onSteps} className={card}>
          <ListChecks aria-hidden className="mt-0.5 size-6 shrink-0 text-primary" />
          <span>
            <span className="block font-semibold">Answer step by step</span>
            <span className="block text-muted-foreground">5 short steps, about 2 minutes. Keeps working if your data drops.</span>
          </span>
        </button>
      </div>
      <h2 className="mt-8 text-subheading">You&apos;ll need</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
        <li>Your 3 UTME subjects (besides English)</li>
        <li>Your WAEC, NECO or NABTEB grades, or &ldquo;awaiting result&rdquo;</li>
        <li>Your UTME score, if you&apos;ve written it</li>
      </ul>
      <p className="mt-6 text-sm">We never ask for your name, phone number or JAMB registration number.</p>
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
  const [handoff] = useState(() => readSession(TEXT_HANDOFF_KEY));
  const [text, setText] = useState(handoff ?? "");
  const [state, setState] = useState<"idle" | "reading" | "slow">("idle");
  const [error, setError] = useState("");

  async function read(message = text) {
    setError("");
    if (!message.trim()) return setError("Type or paste your results first.");
    if (!navigator.onLine) return setError("Reading a message needs internet. Step by step works offline.");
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
      if (res.status === 429) setError(`Too many messages from this network. Try again in ${res.headers.get("retry-after") ?? "a few"} seconds, or answer step by step.`);
      else if (res.status === 422) setError("We couldn't find any subjects or grades. Try 'B3 maths, C4 english', or answer step by step.");
      else setError(body?.error?.message ?? "Something went wrong reading your message. Answer step by step instead.");
    } catch {
      if (controller.signal.aborted) return onTimeout(message);
      setError("We couldn't reach SeatDey. Check your connection, or answer step by step.");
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

  return (
    <div className="mx-auto max-w-[680px] px-4 py-10 sm:px-6">
      <h1 ref={headingRef} tabIndex={-1} className="text-title outline-none">
        Paste or type your results
      </h1>
      <p className="mt-3 rounded-lg bg-risk-bg p-3 text-sm text-risk">Don&apos;t include your name, phone number or JAMB registration number.</p>
      <label htmlFor="message" className="mt-6 block font-semibold">
        Your results, in English or Pidgin
      </label>
      <p id="message-hint" className="text-sm text-muted-foreground">
        Example: <span lang="pcm">{EXAMPLE}</span>
      </p>
      <textarea
        id="message"
        value={text}
        maxLength={MAX_TEXT}
        aria-describedby="message-hint message-count"
        aria-invalid={!!error}
        onChange={(e) => setText(e.target.value)}
        rows={6}
        className={cn("mt-2 block w-full rounded-xl border bg-card p-3", error ? "border-2 border-fail-glyph" : "border-input")}
      />
      <div className="mt-1 flex items-center justify-between text-sm text-muted-foreground">
        <button type="button" onClick={() => setText(EXAMPLE)} className="min-h-11 font-semibold text-primary">
          Use this example
        </button>
        <span id="message-count" className="font-mono">
          {text.length}/{MAX_TEXT}
        </span>
      </div>
      {error && (
        <Alert className="mt-3 border-fail-glyph/40 bg-fail-bg text-fail">
          <AlertTitle>We couldn&apos;t read that</AlertTitle>
          <AlertDescription className="text-fail">{error}</AlertDescription>
        </Alert>
      )}
      <p role="status" className="mt-3 min-h-6 text-sm">
        {state === "reading" && "Reading your message…"}
        {state === "slow" && (
          <>
            Still reading…{" "}
            <button type="button" onClick={onSteps} className="font-semibold text-primary underline underline-offset-4">
              You can answer step by step instead.
            </button>
          </>
        )}
      </p>
      <Button size="cta" onClick={() => read()} disabled={state !== "idle"} aria-busy={state !== "idle"} className="mt-2 w-full disabled:opacity-80 sm:w-auto">
        {state !== "idle" && <Spinner aria-hidden className="size-5" />}
        {state === "idle" ? "Read my message" : "Reading…"}
      </Button>
      <p className="mt-6 text-sm text-muted-foreground">
        Prefer to choose from lists?{" "}
        <button type="button" onClick={onSteps} className="font-semibold text-primary underline underline-offset-4">
          Answer step by step
        </button>
      </p>
    </div>
  );
}

function Review({ draft, course, parseInfo, onChange }: { draft: Draft; course: string; parseInfo: ParseInfo | null; onChange: (step: number) => void }) {
  const rows: [string, React.ReactNode, number][] = [
    ["Course", course, 1],
    ["UTME subjects", ["English Language", ...draft.combination.map(subjectName)].join(", "), 2],
    [
      "O'level",
      draft.sittings.map((s, i) => (
        <span key={i} className="block">
          {s.exam}:{" "}
          {Object.entries(s.grades).map(([subject, g]) => (
            <span key={subject} className="mr-2 inline-block whitespace-nowrap">
              {subjectName(subject)} <span className="font-mono font-semibold">{g === "awaiting" ? "awaiting" : g}</span>
            </span>
          ))}
        </span>
      )),
      3,
    ],
    ["UTME score", draft.scoreStatus === "written" ? <span className="font-mono font-semibold">{draft.score}</span> : "Not provided", 4],
  ];
  return (
    <div className="space-y-4">
      {parseInfo?.unresolved.length ? (
        <Alert className="border-risk-glyph/40 bg-risk-bg text-risk">
          <AlertTitle>We couldn&apos;t read everything</AlertTitle>
          <AlertDescription className="text-risk">
            We couldn&apos;t read: {parseInfo.unresolved.map((u) => `“${u}”`).join(", ")}. Use Change to fix any answer.
          </AlertDescription>
        </Alert>
      ) : null}
      {parseInfo?.provider === "rules" && <p className="text-sm text-muted-foreground">We read this with our basic reader. Please check each answer.</p>}
      <dl className="divide-y divide-border rounded-xl border border-border bg-card px-4">
        {rows.map(([label, value, s]) => (
          <div key={label} className="flex items-start justify-between gap-3 py-3">
            <div className="min-w-0">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="mt-0.5 break-words">{value}</dd>
            </div>
            <button type="button" onClick={() => onChange(s)} className="inline-flex min-h-11 shrink-0 items-center px-1 text-sm font-semibold text-primary underline-offset-4 hover:underline">
              Change<span className="sr-only"> {label.toLowerCase()}</span>
            </button>
          </div>
        ))}
      </dl>
      <p className="text-sm text-muted-foreground">Your answers stay on this phone. Nothing is saved.</p>
    </div>
  );
}
