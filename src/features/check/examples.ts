// Problems JAMB's combination tool can't catch, worded so the rules reader fills every answer (pinned in examples.test.ts).
export type ExampleMessage = { id: string; label: string; lang: "en" | "pcm"; text: string };

export const EXAMPLE_MESSAGES: readonly ExampleMessage[] = [
  {
    id: "law-unilag-maths-d7",
    label: "Law at UNILAG · D7 in Maths",
    lang: "pcm",
    text: "I get B3 for english, B2 literature, C4 government, B3 CRS, C5 economics but maths na D7. JAMB subjects na literature, government and CRS. I score 255 for jamb. I wan read Law for UNILAG.",
  },
  {
    id: "nursing-lasu-physics-pending",
    label: "Nursing at LASU · Physics pending",
    lang: "en",
    text: "WAEC: English B3, Mathematics C4, Biology B2, Chemistry C5. My Physics result is still pending. UTME subjects: Biology, Chemistry, Physics. I want to study Nursing at LASU.",
  },
  {
    id: "pharmacy-ui-score-187",
    label: "Pharmacy at UI · scored 187",
    lang: "pcm",
    text: "I get C4 english, B3 maths, C5 physics, B2 chem, B3 bio for WAEC. JAMB subjects na physics, chem and bio. I score 187 for jamb. Abeg I fit read Pharmacy for UI?",
  },
  {
    id: "medicine-oau-score-290",
    label: "Medicine at OAU · scored 290",
    lang: "en",
    text: "WAEC: English B2, Mathematics A1, Physics B3, Chemistry B2, Biology A1. UTME subjects: Physics, Chemistry, Biology. I scored 290 in UTME. I want to study Medicine at OAU.",
  },
];
