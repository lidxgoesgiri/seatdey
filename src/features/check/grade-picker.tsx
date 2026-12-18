"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { GRADES } from "@/contracts";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useMediaQuery } from "@/hooks/use-media-query";
import { subjectName } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import type { GradeOrAwaiting } from "./draft";

const CREDIT_LAST = GRADES.indexOf("C6");
const loadSheet = () => import("./grade-sheet").then((mod) => mod.GradeSheet);
const GradeSheet = dynamic(loadSheet, { ssr: false });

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
  const [open, setOpen] = useState(false);
  // Stays mounted after the first open so the sheet can play its closing slide.
  const [sheetUsed, setSheetUsed] = useState(false);
  const wide = useMediaQuery("(min-width: 640px)");
  const name = subjectName(subject);
  // Fetch the sheet's chunk while the candidate reads this step, so the first tap opens at once.
  useEffect(() => {
    if (!wide) void loadSheet();
  }, [wide]);

  const trigger = (
    <button
      type="button"
      id={id}
      {...(wide
        ? {}
        : {
            "aria-haspopup": "dialog" as const,
            "aria-expanded": open,
            onClick: () => {
              setSheetUsed(true);
              setOpen(true);
            },
          })}
      aria-describedby={invalid ? `${id}-error` : undefined}
      aria-label={`Grade for ${name}: ${value === "awaiting" ? "awaiting result" : (value ?? "not added")}`}
      className={cn(
        "inline-flex min-h-11 min-w-28 items-center justify-center rounded-lg border bg-card px-3 font-semibold transition-[background-color,border-color,transform] duration-(--dur-fast) hover:bg-accent active:scale-[0.98]",
        value && value !== "awaiting" ? "border-input font-mono" : "border-dashed border-input text-primary",
        invalid && "border-2 border-fail-glyph",
      )}
    >
      {value === "awaiting" ? "Awaiting" : (value ?? "Add grade")}
    </button>
  );

  // One radio group for all ten answers, so arrow keys move through them and the current grade is announced as checked.
  const grades = (
    <ToggleGroup
      type="single"
      aria-label={`Grade for ${name}`}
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
        <ToggleGroupItem key={g} value={g} className={cn("font-mono", i > CREDIT_LAST && "data-[state=off]:text-muted-foreground")}>
          {g}
        </ToggleGroupItem>
      ))}
      <p className="col-span-3 text-xs text-muted-foreground">A1 to C6 count as credits.</p>
      <ToggleGroupItem value="awaiting" className="col-span-3">
        Awaiting result
      </ToggleGroupItem>
    </ToggleGroup>
  );

  if (wide)
    return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>{trigger}</PopoverTrigger>
        <PopoverContent className="w-72 p-3" align="end">
          <p className="mb-2 text-sm font-semibold">{name}</p>
          {grades}
        </PopoverContent>
      </Popover>
    );

  return (
    <>
      {trigger}
      {sheetUsed && (
        <GradeSheet open={open} onOpenChange={setOpen} name={name}>
          {grades}
        </GradeSheet>
      )}
    </>
  );
}
