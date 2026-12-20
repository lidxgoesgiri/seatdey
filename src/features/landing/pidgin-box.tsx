"use client";

import { ArrowRight, MessageSquareText } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useApp } from "@/components/providers";
import { ScrambleText } from "@/components/site/scramble-text";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { EXAMPLE_MESSAGES } from "@/features/check/examples";
import { EXAMPLE_MESSAGE, TEXT_HANDOFF_KEY, writeSession } from "@/features/check/text-handoff";
import { Marked } from "@/features/landing/section";

/** The hero's motif card: type a message the way you'd text a friend. Desktop puts the examples in a column of their own. */
export function PidginBox() {
  const { t } = useApp();
  const p = t.landing.pidgin;
  // The same chips as /check's text mode, so both pages read them from one list.
  const labels: Record<string, string | undefined> = t.check.text.exampleLabels;
  const router = useRouter();
  const [text, setText] = useState("");
  // The /check route may still be loading on a slow connection; the spinner shows the tap was taken.
  const [pending, startTransition] = useTransition();
  const typed = text.trim().length > 0;
  const read = (message: string) => {
    writeSession(TEXT_HANDOFF_KEY, message);
    startTransition(() => router.push("/check?mode=text"));
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        read(typed ? text.trim() : EXAMPLE_MESSAGE);
      }}
      className="rounded-card border bg-card p-5 sm:p-6 lg:grid lg:grid-cols-12 lg:gap-x-10 lg:p-8"
    >
      <div className="lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
          <h2 className="flex items-center gap-2 text-title">
            <MessageSquareText aria-hidden className="size-5 shrink-0 text-primary" />
            <ScrambleText text={p.title} />
          </h2>
          <p className="text-sm font-medium text-primary">
            {/* ml-1: the bracket's stroke stands clear of the word before it. */}
            <Marked text={p.languages} kind="bracket" tone="primary" className="ml-1" />
          </p>
        </div>
        <label htmlFor="pidgin-message" className="mt-3 block text-[0.9375rem] text-muted-foreground">
          {p.label}
        </label>
        <Textarea
          id="pidgin-message"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          maxLength={1000}
          placeholder={EXAMPLE_MESSAGE}
          className="mt-3 min-h-28 resize-none bg-background"
        />
        <Button
          type="submit"
          variant="secondary"
          size="touch"
          disabled={pending}
          aria-busy={pending}
          className="group/cta mt-4 border-primary text-primary disabled:opacity-80"
        >
          {typed ? p.readMessage : p.tryExample}
          {pending ? (
            <Spinner aria-hidden />
          ) : (
            <ArrowRight aria-hidden className="size-4 transition-transform duration-(--dur-fast) ease-move group-hover/cta:translate-x-0.5" />
          )}
        </Button>
        <p className="mt-2 text-sm text-muted-foreground">{p.privacy}</p>
      </div>

      <div className="mt-5 border-t pt-4 lg:col-span-5 lg:mt-0 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
        <p id="pidgin-examples" className="text-sm font-medium text-muted-foreground">
          {p.examples}
        </p>
        <ul aria-labelledby="pidgin-examples" className="mt-2 flex flex-wrap gap-2 lg:mt-3 lg:flex-col">
          {EXAMPLE_MESSAGES.map((example) => (
            <li key={example.id}>
              <button
                type="button"
                disabled={pending}
                onClick={() => read(example.text)}
                className="inline-flex min-h-11 items-center rounded-chip border border-input bg-card px-3.5 text-left text-sm transition-[background-color,border-color,transform,opacity] duration-(--dur-fast) ease-out hover:border-primary hover:bg-accent active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45 lg:w-full lg:rounded-card lg:py-2.5"
              >
                {labels[example.id] ?? example.label}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </form>
  );
}
