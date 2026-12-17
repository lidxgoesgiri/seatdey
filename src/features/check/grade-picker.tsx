"use client";

import { useState } from "react";
import { GRADES } from "@/contracts";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { subjectName } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import type { GradeOrAwaiting } from "./draft";

const CREDIT_LAST = GRADES.indexOf("C6");

/** Tap a row, pick from a 3×3 grid (PRD §5.5.4). Recognition over recall: no grade codes to type. */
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
  const pick = (g: GradeOrAwaiting) => {
    onChange(g);
    setOpen(false);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        id={id}
        aria-invalid={invalid || undefined}
        aria-label={`Grade for ${subjectName(subject)}: ${value === "awaiting" ? "awaiting result" : (value ?? "not added")}`}
        className={cn(
          "inline-flex min-h-11 min-w-28 items-center justify-center rounded-lg border bg-card px-3 font-semibold transition-colors duration-(--dur-fast)",
          value && value !== "awaiting" ? "border-input font-mono" : "border-dashed border-input text-primary",
          invalid && "border-2 border-fail-glyph",
        )}
      >
        {value === "awaiting" ? "Awaiting" : (value ?? "Add grade")}
      </PopoverTrigger>
      <PopoverContent className="w-72 p-3" align="end">
        <p className="mb-2 text-sm font-semibold">{subjectName(subject)}</p>
        <div className="grid grid-cols-3 gap-2">
          {GRADES.map((g, i) => (
            <button
              key={g}
              type="button"
              aria-pressed={value === g}
              onClick={() => pick(g)}
              className={cn(
                "min-h-11 rounded-lg border font-mono font-semibold transition-colors duration-(--dur-fast)",
                value === g ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card hover:bg-accent",
                i > CREDIT_LAST && value !== g && "text-muted-foreground",
              )}
            >
              {g}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">A1 to C6 count as credits.</p>
        <button
          type="button"
          aria-pressed={value === "awaiting"}
          onClick={() => pick("awaiting")}
          className={cn(
            "mt-2 min-h-11 w-full rounded-lg border font-semibold transition-colors duration-(--dur-fast)",
            value === "awaiting" ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card hover:bg-accent",
          )}
        >
          Awaiting result
        </button>
      </PopoverContent>
    </Popover>
  );
}
