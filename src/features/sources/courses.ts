import type { RequirementStatus } from "@/lib/catalog";

/** `institution` is the short name shown in results; `institutionName` is only searched, so "Lagos" or "Ibadan" match. */
export type CourseEntry = { id: string; name: string; institution: string; institutionName: string; status: RequirementStatus };

/** Courses whose name or university contains every typed word (any case) in the picked status; null until something is typed or picked. */
export function findCourses(courses: readonly CourseEntry[], query: string, status: RequirementStatus | "All"): CourseEntry[] | null {
  const words = query.toLowerCase().split(/[\s,]+/).filter(Boolean);
  if (!words.length && status === "All") return null;
  return courses.filter(
    (c) =>
      (status === "All" || c.status === status) &&
      words.every((w) => `${c.name} ${c.institution} ${c.institutionName}`.toLowerCase().includes(w)),
  );
}
