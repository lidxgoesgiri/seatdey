// The heading scramble: each word shows random letters that lock into the real word from left to right. Pure, so a
// frame is a function of the time alone; the timing keeps a whole heading under about a second.

/** How often the letters still scrambling change: about 20 times a second, like fast typing. */
export const TICK_MS = 50;
/** One word, from all random letters to the real word. */
export const WORD_MS = 640;
// The first 30% of a word's time is all random letters; then the real ones lock in, left to right.
const HOLD = 0.3;
// Each word starts up to 70 ms after the one before it, and the last one at most 360 ms after the first.
const STAGGER_MS = 70;
const SPREAD_MS = 360;

/** When word `index` of `count` starts, in ms after its heading starts. */
export const wordDelay = (index: number, count: number) => (count > 1 ? index * Math.min(STAGGER_MS, SPREAD_MS / (count - 1)) : 0);
/** How long a heading of `count` words takes until its last word is real. */
export const scrambleMs = (count: number) => (count > 0 ? wordDelay(count - 1, count) + WORD_MS : 0);

/** The form and a result are read to act on, so their headings (and the footer under them) show their words at once. */
export const plainHeadings = (pathname: string | null) => /^\/(check|r)(\/|$)/.test(pathname ?? "");

const isLetter = (ch: string) => (ch >= "a" && ch <= "z") || (ch >= "A" && ch <= "Z");
export const hasLetter = (word: string) => [...word].some(isLetter);

// A stand-in letter keeps the case and roughly the width of the letter it covers, so the word barely changes size.
const LOOKALIKES = ["fijlrt", "mw", "abcdeghknopqsuvxyz", "IJ", "MW", "ABCDEFGHKLNOPQRSTUVXYZ"];

// An integer hash instead of Math.random: the same inputs always give the same letters, so renders stay pure.
function mix(a: number, b: number, c: number) {
  let h = (a ^ Math.imul(b + 1, 0x9e3779b1) ^ Math.imul(c + 1, 0x85ebca77)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/** A seed from the text itself (FNV-1a), so each heading scrambles its own way. */
export function textSeed(text: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

/**
 * `word` as shown `elapsed` ms after its own start (before it: all random). Only the letters A–Z and a–z change, into
 * other letters of the same case; spaces, digits and punctuation stay where they are. Null once it is the real word.
 */
export function scrambleWord(word: string, elapsed: number, tick: number, seed: number): string | null {
  const chars = [...word];
  const letters = chars.filter(isLetter).length;
  if (!letters || elapsed >= WORD_MS) return null;
  let k = 0;
  return chars
    .map((ch) => {
      if (!isLetter(ch)) return ch;
      k += 1;
      if (elapsed >= WORD_MS * (HOLD + ((1 - HOLD) * k) / letters)) return ch;
      const pool = LOOKALIKES.find((set) => set.includes(ch)) ?? LOOKALIKES[2];
      return pool[mix(seed, tick, k) % pool.length];
    })
    .join("");
}

// Split on breakable whitespace only: a no-break space keeps its two words in one piece, so they never part.
const BREAKABLE = /([^\S\u00a0]+)/;
const isSpace = (token: string) => /^[^\S\u00a0]+$/.test(token);

/** A word (numbered across the whole heading) or the spaces between words. */
export type Token = { text: string; word?: number };

/** Splits a heading's parts, in order, into words and spaces; `words` lists every word once, by its number. */
export function tokenize(texts: readonly string[]) {
  const words: string[] = [];
  const parts = texts.map((text) =>
    text
      .split(BREAKABLE)
      .filter(Boolean)
      .map((token): Token => (isSpace(token) ? { text: token } : { text: token, word: words.push(token) - 1 })),
  );
  return { words, parts };
}

/** The number of the last word in `tokens`, if it has one. */
export const lastWord = (tokens: readonly Token[]) => tokens.reduce<number | undefined>((last, token) => token.word ?? last, undefined);
