// Course search on /check. Every typed word must start a word of the course or its school, so "Engineering" finds
// nothing (and the empty state says so) instead of a list of loose fuzzy matches.

// Apostrophes and dots join a word ("U.I." is "ui", "B.Pharm" is "bpharm"); any other mark splits words.
const words = (text: string) =>
  text
    .toLowerCase()
    .replace(/['’.]/g, "")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

type Named = { name: string; aliases: string[] };

/** What a candidate might type for a course: its names and its school's names. */
export const courseKeywords = (programme: Named, institution: Named & { shortName: string }) => [
  programme.name,
  ...programme.aliases,
  institution.name,
  institution.shortName,
  ...institution.aliases,
];

/** True when each typed word starts some word of the names, in any letter case and with any punctuation. */
export function matchesCourse(search: string, names: string[]): boolean {
  const have = names.flatMap(words);
  return words(search).every((typed) => have.some((word) => word.startsWith(typed)));
}
