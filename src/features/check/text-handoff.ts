// A message typed on the landing page reaches the text step through sessionStorage, never the URL,
// because it holds grades: query strings reach server logs and browser history.
export const TEXT_HANDOFF_KEY = "seatdey:text";
export const DRAFT_KEY = "seatdey:draft";

export const EXAMPLE_MESSAGE =
  "I get B3 maths, C4 english, B2 biology, C5 chemistry, C6 physics. JAMB subjects na biology, chemistry, physics. I wan read Nursing for UNILAG.";

export function readSession(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeSession(key: string, value: string | null) {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, value);
  } catch {
    // Private mode or storage disabled: the flow still works, it just won't remember.
  }
}
