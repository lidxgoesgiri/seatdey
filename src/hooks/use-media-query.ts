import { useCallback, useSyncExternalStore } from "react";

/** True while the media query matches. The server and the first render assume it does not. */
export function useMediaQuery(query: string): boolean {
  // Stable per query: a new function on every render would make React re-subscribe on every render.
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}
