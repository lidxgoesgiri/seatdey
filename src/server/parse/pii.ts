// Removes personal data before free text leaves the server (Gemini's free tier may use prompts to improve its products).
// shortcut: regex-only, so a bare first name, school or town without a cue phrase still passes; add a name-entity pass if real messages show leaks.

const REDACTED = "[REDACTED]";

const PATTERNS: RegExp[] = [
  /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, // email
  /(?:\+?234[\s-]?|\b0)[789][01]\d(?:[\s.-]?\d){7}\b/g, // Nigerian mobile, local or +234, digits grouped or not
  /\b\d{8,}[A-Za-z]{0,2}\b/g, // JAMB registration number, NIN, BVN, account numbers
];

// "my name is Ada", "I am Tunde Bello", "na me be Chioma": capitalised words after a cue phrase.
const NAME_CUE = /\b((?:[Mm]y name is|[Mm]y name na|I am|I'm|[Nn]a me be|[Cc]all me)\s+)([A-Z][a-z'-]+(?:\s+[A-Z][a-z'-]+)?)/g;

/** Redacts personal data. `keep` holds lowercase words that must survive, such as course and institution names. */
export function redactPii(text: string, keep: ReadonlySet<string> = new Set()): { text: string; redactions: number } {
  let redactions = 0;
  let out = text;
  for (const pattern of PATTERNS) {
    out = out.replace(pattern, () => {
      redactions++;
      return REDACTED;
    });
  }
  out = out.replace(NAME_CUE, (match, cue: string, name: string) => {
    if (keep.has(name.toLowerCase()) || keep.has(name.split(/\s+/)[0].toLowerCase())) return match;
    redactions++;
    return cue + REDACTED;
  });
  return { text: out, redactions };
}
