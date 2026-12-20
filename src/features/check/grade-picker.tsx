"use client";

import { useState } from "react";
import { GRADES } from "@/contracts";
import { useApp } from "@/components/providers";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useMediaQuery } from "@/hooks/use-media-query";
import { formatTemplate } from "@/i18n";
import { subjectName } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import type { GradeOrAwaiting } from "./draft";

const CREDIT_LAST = GRADES.indexOf("C6");
const WIDE = "(min-width: 640px)";

type Sheet = typeof import("./grade-sheet").GradeSheet;
let sheet: Promise<Sheet> | undefined;
// One load per page, shared by every row; a failed load is tried again on the next call.
const loadSheet = () =>
  (sheet ??= import("./grade-sheet").then(
    (mod) => mod.GradeSheet,
    (error) => {
      sheet = undefined;
      throw error;
    },
  ));

/** Fetches the phone grade sheet ahead of use, so grades can still be picked if the connection drops later. */
export function preloadGradeSheet() {
  if (!window.matchMedia(WIDE).matches) loadSheet().catch(() => {});
}

/**
 * Tap a row, pick from a 3×3 grid (PRD §5.5.4). Recognition over recall: no grade codes to type.
 * Phones get a bottom sheet within thumb reach (PRD §6.6 #14); wider screens keep the popover by the row.
 */
export function GradePicker({
  id,
  subject,
  value,
  invalid,
  onChange,
}: {
  id: string;
  subject: string;
  value: GradeOrAwaiting | undefined;
  invalid?: boolean;
  onChange: (grade: GradeOrAwaiting) => void;
}) {
  const copy = useApp().t.check.grade;
  const [open, setOpen] = useState(false);
  // Stays mounted after the first open so the sheet can play its closing slide.
  const [GradeSheet, setGradeSheet] = useState<Sheet>();
  // The sheet couldn't load (offline before it was ever fetched): the popover holds the same choices.
  const [noSheet, setNoSheet] = useState(false);
  const popover = useMediaQuery(WIDE) || noSheet;
  const name = subjectName(subject);

  const trigger = (
    <button
      type="button"
      id={id}
      {...(popover
        ? {}
        : {
            "aria-haspopup": "dialog" as const,
            "aria-expanded": open,
            onClick: () => {
              setOpen(true);
              loadSheet().then(
                (loaded) => setGradeSheet(() => loaded),
                () => setNoSheet(true),
              );
            },
          })}
      aria-describedby={invalid ? `${id}-error` : undefined}
      aria-label={formatTemplate(copy.trigger, { subject: name, grade: value === "awaiting" ? copy.awaitingValue : (value ?? copy.notAdded) })}
      className={cn(
        "inline-flex min-h-11 min-w-28 items-center justify-center rounded-control border bg-card px-3 font-medium transition-[background-color,border-color,transform] duration-(--dur-fast) ease-out hover:bg-accent active:scale-[0.97]",
        value && value !== "awaiting" ? "border-input font-mono" : "border-dashed border-input text-primary",
        invalid && "border-2 border-fail-glyph",
      )}
    >
      {value === "awaiting" ? copy.awaitingShort : (value ?? copy.add)}
    </button>
  );

  // One radio group for all ten answers, so arrow keys move through them and the current grade is announced as checked.
  const grades = (
    <ToggleGroup
      type="single"
      aria-label={formatTemplate(copy.group, { subject: name })}
      value={value ?? ""}
      onValueChange={(g) => {
        if (g) onChange(g as GradeOrAwaiting);
        setOpen(false);
      }}
      variant="choice"
      size="touch"
      className="grid w-full grid-cols-3"
    >
      {GRADES.map((g, i) => (
        <ToggleGroupItem key={g} value={g} className={cn("font-mono tabular-nums", i > CREDIT_LAST && "data-[state=off]:text-muted-foreground")}>
          {g}
        </ToggleGroupItem>
      ))}
      <p className="col-span-3 text-xs text-muted-foreground">{copy.credits}</p>
      <ToggleGroupItem value="awaiting" className="col-span-3">
        {copy.awaiting}
      </ToggleGroupItem>
    </ToggleGroup>
  );

  if (popover)
    return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>{trigger}</PopoverTrigger>
        <PopoverContent className="w-72 p-3" align="end">
          <p className="mb-2 text-sm font-medium">{name}</p>
          {grades}
        </PopoverContent>
      </Popover>
    );

  return (
    <>
      {trigger}
      {GradeSheet && (
        <GradeSheet open={open} onOpenChange={setOpen} name={name}>
          {grades}
        </GradeSheet>
      )}
    </>
  );
}
