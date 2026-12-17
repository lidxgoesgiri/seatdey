"use client";

import { WifiOff } from "lucide-react";
import { useSyncExternalStore } from "react";

const subscribe = (onChange: () => void) => {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
};

/** The engine and data are already on the page, so a dropped connection doesn't stop a check (PRD §5.6). */
export function OfflineBanner() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  return (
    <div role="status" aria-live="polite">
      {!online && (
        <p className="flex items-center justify-center gap-2 bg-unknown-bg px-4 py-2 text-sm font-semibold text-foreground">
          <WifiOff aria-hidden className="size-4" /> You&apos;re offline. Checks still work on this page.
        </p>
      )}
    </div>
  );
}
