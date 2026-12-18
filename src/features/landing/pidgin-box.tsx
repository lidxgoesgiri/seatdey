"use client";

import { ArrowRight, MessageSquareText } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { EXAMPLE_MESSAGE, TEXT_HANDOFF_KEY, writeSession } from "@/features/check/text-handoff";

export function PidginBox() {
  const router = useRouter();
  const [text, setText] = useState("");
  // The /check route may still be loading on a slow connection; the spinner shows the tap was taken.
  const [pending, startTransition] = useTransition();
  const typed = text.trim().length > 0;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        writeSession(TEXT_HANDOFF_KEY, typed ? text.trim() : EXAMPLE_MESSAGE);
        startTransition(() => router.push("/check?mode=text"));
      }}
      className="rounded-2xl border border-border bg-card p-5 shadow-sm transition-[border-color,box-shadow] duration-(--dur-base) focus-within:border-primary/40 focus-within:shadow-md"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-subheading">
          <MessageSquareText aria-hidden className="size-5 text-primary" />
          Just type it
        </h2>
        <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">English or Pidgin</span>
      </div>
      <label htmlFor="pidgin-message" className="mt-1 block text-[0.9375rem] text-muted-foreground">
        Write your grades and course the way you&apos;d text a friend. We fill the form, you check it.
      </label>
      <Textarea
        id="pidgin-message"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={4}
        maxLength={1000}
        placeholder={EXAMPLE_MESSAGE}
        className="mt-3 min-h-28 resize-none text-base"
      />
      <Button type="submit" variant="outline" size="touch" disabled={pending} aria-busy={pending} className="group/cta mt-3 border-primary text-primary disabled:opacity-80">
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
