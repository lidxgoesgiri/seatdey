import { describe, expect, it } from "vitest";
import { DICTIONARIES } from "@/i18n";
import { hasLetter, lastWord, plainHeadings, scrambleMs, scrambleWord, textSeed, TICK_MS, tokenize, wordDelay, WORD_MS } from "./scramble";

const SEED = textSeed("Check what we understood");

describe("plainHeadings", () => {
  it("keeps headings plain on the form and on a result, and nowhere else", () => {
    for (const path of ["/check", "/check/", "/r", "/r/"]) expect(plainHeadings(path)).toBe(true);
    for (const path of ["/", "/sources", "/rules", "/checks", null]) expect(plainHeadings(path)).toBe(false);
  });
});

describe("scrambleWord", () => {
  it("changes only letters, into letters of the same case, and keeps the length", () => {
    for (const word of ["write?", "O’level", "Post-UTME", "B3:", "SeatDey’s", "cut-off,"]) {
      for (let tick = 0; tick < 12; tick++) {
        const shown = scrambleWord(word, 0, tick, SEED)!;
        expect(shown).toHaveLength(word.length);
        [...word].forEach((ch, i) => {
          if (/[a-z]/.test(ch)) expect(shown[i]).toMatch(/[a-z]/);
          else if (/[A-Z]/.test(ch)) expect(shown[i]).toMatch(/[A-Z]/);
          else expect(shown[i]).toBe(ch);
        });
      }
    }
  });

  it("is all random at first, then locks the real letters in from left to right", () => {
    const word = "understood";
    const lockedPrefix = (elapsed: number) => {
      const shown = scrambleWord(word, elapsed, 3, SEED) ?? word;
      let n = 0;
      while (n < word.length && shown[n] === word[n]) n++;
      return n;
    };
    expect(scrambleWord(word, -200, 0, SEED)).not.toBe(word);
    expect(lockedPrefix(0.1 * WORD_MS)).toBeLessThan(word.length);
    let previous = 0;
    for (let elapsed = 0; elapsed <= WORD_MS; elapsed += TICK_MS) {
      const locked = lockedPrefix(elapsed);
      expect(locked).toBeGreaterThanOrEqual(previous);
      previous = locked;
    }
    // About half the word is real two thirds of the way in.
    expect(lockedPrefix(0.65 * WORD_MS)).toBeGreaterThanOrEqual(4);
  });

  it("returns null once the word is real, and for words without letters", () => {
    expect(scrambleWord("Fits", WORD_MS, 13, SEED)).toBeNull();
    expect(scrambleWord("2027", 0, 0, SEED)).toBeNull();
    expect(scrambleWord("·", 0, 0, SEED)).toBeNull();
    expect(hasLetter("2027")).toBe(false);
    expect(hasLetter("B3")).toBe(true);
  });

  it("gives the same letters for the same tick and new letters on the next ticks", () => {
    expect(scrambleWord("Questions", 0, 4, SEED)).toBe(scrambleWord("Questions", 0, 4, SEED));
    const frames = new Set(Array.from({ length: 6 }, (_, tick) => scrambleWord("Questions", 0, tick, SEED)));
    expect(frames.size).toBeGreaterThan(3);
  });
});

describe("timing", () => {
  it("staggers words and keeps a long heading under a second", () => {
    expect(scrambleMs(1)).toBe(WORD_MS);
    expect(wordDelay(1, 4)).toBeGreaterThan(0);
    expect(wordDelay(2, 4)).toBeGreaterThan(wordDelay(1, 4));
    expect(scrambleMs(12)).toBeLessThanOrEqual(1000);
    expect(scrambleMs(0)).toBe(0);
  });
});

describe("heading splits", () => {
  it("fall at spaces in every language, so a mark never cuts a word in two", () => {
    type Split = { before: string; marked: string; after?: string };
    for (const t of Object.values(DICTIONARIES)) {
      const splits: Split[] = [t.landing.hero.title, t.landing.seats.title, t.landing.limits.title, ...t.landing.how.steps.map((s) => s.title), t.check.flow.reviewTitle];
      for (const { before, marked, after = "" } of splits) {
        const parts = [before, marked, after].filter(Boolean);
        for (let i = 1; i < parts.length; i++) expect(/\s$/.test(parts[i - 1]) || /^\s/.test(parts[i]), JSON.stringify(parts)).toBe(true);
      }
    }
  });
});

describe("tokenize", () => {
  it("numbers words across parts and keeps spaces and no-break spaces", () => {
    const { words, parts } = tokenize(["See what ", "fits", ", and why", "Post-UTME\u00a0200"]);
    expect(words).toEqual(["See", "what", "fits", ",", "and", "why", "Post-UTME\u00a0200"]);
    expect(parts[0]).toEqual([{ text: "See", word: 0 }, { text: " " }, { text: "what", word: 1 }, { text: " " }]);
    expect(parts.map((tokens) => tokens.map((token) => token.text).join(""))).toEqual(["See what ", "fits", ", and why", "Post-UTME\u00a0200"]);
    expect(lastWord(parts[2])).toBe(5);
    expect(lastWord(tokenize([""]).parts[0])).toBeUndefined();
  });
});
