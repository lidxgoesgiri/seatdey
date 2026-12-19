import { describe, expect, it } from "vitest";
import { findCourses, type CourseEntry } from "./courses";

const courses: CourseEntry[] = [
  { id: "unilag-nursing", name: "Nursing Science", institution: "UNILAG", institutionName: "University of Lagos", status: "Verified" },
  { id: "ui-nursing", name: "Nursing Science", institution: "UI", institutionName: "University of Ibadan", status: "One source" },
  { id: "uniport-law", name: "Civil Law", institution: "UNIPORT", institutionName: "University of Port Harcourt", status: "Can't tell" },
];
const ids = (found: CourseEntry[] | null) => found?.map((c) => c.id);

describe("findCourses", () => {
  it("matches every typed word against the course, short or full university name, in any case", () => {
    expect(ids(findCourses(courses, "nursing", "All"))).toEqual(["unilag-nursing", "ui-nursing"]);
    expect(ids(findCourses(courses, "Nursing, unilag", "All"))).toEqual(["unilag-nursing"]);
    expect(ids(findCourses(courses, "ibadan", "All"))).toEqual(["ui-nursing"]);
    expect(ids(findCourses(courses, "law port harcourt", "All"))).toEqual(["uniport-law"]);
    expect(ids(findCourses(courses, "dentistry", "All"))).toEqual([]);
  });

  it("keeps the picked status, and lists nothing until something is typed or picked", () => {
    expect(ids(findCourses(courses, "", "Can't tell"))).toEqual(["uniport-law"]);
    expect(ids(findCourses(courses, "nursing", "Can't tell"))).toEqual([]);
    expect(findCourses(courses, "  ", "All")).toBeNull();
  });
});
