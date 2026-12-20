"use client";

import { MotionConfig } from "motion/react";
import { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import { Toaster } from "@/components/ui/sonner";
import { DICTIONARIES, type Dictionary, type Locale } from "@/i18n";

type Theme = "light" | "dark";

type AppContextValue = {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: Dictionary;
  theme: Theme;
  setTheme: (next: Theme) => void;
  toggleTheme: () => void;
};

const AppContext = createContext<AppContextValue | null>(null);

// The inline script in layout.tsx reads THEME_KEY too, to paint a stored dark theme before hydration.
const LOCALE_KEY = "seatdey.locale";
const THEME_KEY = "seatdey.theme";
const PREFS_EVENT = "seatdey:prefs";

// Choices that storage refused (blocked cookies, some private modes): they still apply until the page is left.
const unsaved = new Map<string, string>();

function read(key: string) {
  if (unsaved.has(key)) return unsaved.get(key);
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
    unsaved.delete(key);
  } catch {
    unsaved.set(key, value);
  }
  window.dispatchEvent(new Event(PREFS_EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(PREFS_EVENT, onChange);
  // Another tab changed a preference.
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(PREFS_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

const readLocale = (): Locale => (read(LOCALE_KEY) === "pcm" ? "pcm" : "en");
// Light unless the visitor picked dark here, whatever the OS setting.
const readTheme = (): Theme => (read(THEME_KEY) === "dark" ? "dark" : "light");
const setLocale = (next: Locale) => write(LOCALE_KEY, next);
const setTheme = (next: Theme) => write(THEME_KEY, next);
const toggleTheme = () => setTheme(readTheme() === "dark" ? "light" : "dark");

/** Language and theme for the whole app. Pages are static, so the server and the first client render use English and light. */
export function Providers({ children }: { children: React.ReactNode }) {
  const locale = useSyncExternalStore(subscribe, readLocale, (): Locale => "en");
  const theme = useSyncExternalStore(subscribe, readTheme, (): Theme => "light");

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  // Reads the store, not `theme`: the hydration render still says "light", and dropping the class the head script set
  // for that one render would flash light colours through every colour transition.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", readTheme() === "dark");
    // The browser bar takes the app's page colour, not the OS theme's: the app is light unless the visitor picks dark.
    // Next re-creates the meta tag on each client navigation, so it is painted again whenever the head changes.
    const paintBar = () => {
      const page = getComputedStyle(root).getPropertyValue("--background").trim();
      for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
        if (meta.getAttribute("content") !== page) meta.setAttribute("content", page);
      }
    };
    paintBar();
    const head = new MutationObserver(paintBar);
    head.observe(document.head, { childList: true });
    return () => head.disconnect();
  }, [theme]);

  const value = useMemo<AppContextValue>(
    () => ({ locale, setLocale, t: DICTIONARIES[locale], theme, setTheme, toggleTheme }),
    [locale, theme],
  );

  return (
    <AppContext.Provider value={value}>
      <MotionConfig reducedMotion="user">
        {children}
        <Toaster position="bottom-right" theme={theme} containerAriaLabel={value.t.common.notifications} />
      </MotionConfig>
    </AppContext.Provider>
  );
}

export function useApp() {
  const value = useContext(AppContext);
  if (!value) throw new Error("useApp must be used inside <Providers>");
  return value;
}
