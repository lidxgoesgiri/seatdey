"use client";

import { ArrowRight, MessageSquareText } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { EXAMPLE_MESSAGES } from "@/features/check/examples";
import { EXAMPLE_MESSAGE, TEXT_HANDOFF_KEY, writeSession } from "@/features/check/text-handoff";

export function PidginBox() {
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
      className="rounded-card border bg-card p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
        <h2 className="flex items-center gap-2 text-title">
          <MessageSquareText aria-hidden className="size-5 shrink-0 text-primary" />
          Just type it
        </h2>
        <Badge variant="primary" className="font-mono">
          English or Pidgin
        </Badge>
      </div>
      <label htmlFor="pidgin-message" className="mt-3 block text-[0.9375rem] text-muted-foreground">
        Write your grades and course the way you&apos;d text a friend. We fill the form, you check it.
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
      <p id="pidgin-examples" className="mt-4 text-sm font-medium text-muted-foreground">
        Tap an example message:
      </p>
      <ul aria-labelledby="pidgin-examples" className="mt-2 flex flex-wrap gap-2">
        {EXAMPLE_MESSAGES.map((example) => (
          <li key={example.id}>
            <button
              type="button"
              disabled={pending}
              onClick={() => read(example.text)}
              className="inline-flex min-h-11 items-center rounded-chip border border-input bg-card px-3.5 text-left text-sm transition-[background-color,border-color,transform,opacity] duration-(--dur-fast) ease-out hover:border-primary hover:bg-accent active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45"
            >
              {example.label}
            </button>
          </li>
        ))}
      </ul>
      <Button
        type="submit"
        variant="secondary"
        size="touch"
        disabled={pending}
        aria-busy={pending}
        className="group/cta mt-4 border-primary text-primary disabled:opacity-80"
      >
        {typed ? "Read my message" : "Try the example"}
        {pending ? (
          <Spinner aria-hidden />
        ) : (
          <ArrowRight aria-hidden className="size-4 transition-transform duration-(--dur-fast) ease-move group-hover/cta:translate-x-0.5" />
        )}
      </Button>
      <p className="mt-2 text-sm text-muted-foreground">Leave out your name and phone number. We read the message once and don&apos;t store it.</p>
    </form>
  );
}
