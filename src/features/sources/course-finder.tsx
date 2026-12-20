"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useApp } from "@/components/providers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Toggle } from "@/components/ui/toggle";
import { StatusBadge } from "@/features/result/status-badge";
import { STATUS_TONE } from "@/features/result/status-tone";
import { formatTemplate } from "@/i18n";
import type { RequirementStatus } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { findCourses, type CourseEntry } from "./courses";
import { SectionHeading } from "./sources-text";

const FILTERS: readonly (RequirementStatus | "All")[] = ["All", "Verified", "One source", "Sources disagree", "Can't tell"];
const subscribe = () => () => {};
// Course blocks on /sources are <li id={programme id}><details>; ":scope >" keeps an institution's id from opening its first course.
const openCourse = (id: string) => document.getElementById(id)?.querySelector(":scope > details")?.setAttribute("open", "");

/** Search and status chips over every course on /sources; each match jumps to that course's block below. */
export function CourseFinder({ courses }: { courses: CourseEntry[] }) {
  const { t } = useApp();
  const copy = t.sources.finder;
  // False in the server HTML and while hydrating: invisible until it works, yet holding its space so nothing below jumps.
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<RequirementStatus | "All">("All");
  const search = useRef<HTMLInputElement>(null);
  const found = findCourses(courses, query, status);

  // A link straight to a course (/sources#unilag-law) opens its block too.
  useEffect(() => {
    if (location.hash) openCourse(location.hash.slice(1));
  }, []);

  return (
    <section
      aria-labelledby="find-course-title"
      className={cn("rounded-card border bg-card p-5 noscript:hidden sm:p-6", !ready && "invisible")}
    >
      <SectionHeading id="find-course-title" text={copy.title} className="text-title" />
      <Label htmlFor="find-course-search" className="mt-4">
        {copy.label}
      </Label>
      <Input
        ref={search}
        id="find-course-search"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={copy.placeholder}
        autoComplete="off"
        className="mt-1.5"
      />
      <div className="mt-3 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Toggle
            key={f}
            variant="choice"
            size="touch"
            className="rounded-chip"
            pressed={status === f}
            onPressedChange={() => setStatus(status === f ? "All" : f)}
          >
            {/* Same status words as the badges. */}
            {f === "All" ? copy.all : t.common.status[STATUS_TONE[f].key]}
          </Toggle>
        ))}
      </div>
      <p role="status" className="mt-4 text-sm text-muted-foreground">
        {formatTemplate(copy.count, { shown: found?.length ?? courses.length, total: courses.length })}
      </p>
      {found &&
        (found.length ? (
          <ul className="-mx-3 mt-2 grid gap-1 sm:grid-cols-2 sm:gap-x-4">
            {found.map((c) => (
              <li key={c.id}>
                <a
                  href={`#${c.id}`}
                  onClick={() => openCourse(c.id)}
                  className="flex min-h-11 items-center justify-between gap-3 rounded-control px-3 py-2.5 text-[0.9375rem] transition-colors duration-(--dur-fast) hover:bg-foreground/5"
                >
                  <span className="min-w-0 font-medium text-primary">
                    {c.name}, {c.institution}
                  </span>
                  <StatusBadge status={c.status} />
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <p>{copy.empty}</p>
            <Button
              variant="secondary"
              onClick={() => {
                setQuery("");
                setStatus("All");
                search.current?.focus();
              }}
            >
              {copy.clear}
            </Button>
          </div>
        ))}
    </section>
  );
}
