"use client";

import { WifiOff } from "lucide-react";
import { useSyncExternalStore } from "react";
import { useApp } from "@/components/providers";
import { Alert, AlertTitle } from "@/components/ui/alert";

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
  const { t } = useApp();
  return (
    <div role="status" aria-live="polite">
      {!online && (
        <div className="mx-auto max-w-6xl px-4 pt-3 sm:px-6">
          {/* No role="alert": the polite status region above announces it without interrupting. */}
          <Alert variant="unknown" role={undefined}>
            <WifiOff aria-hidden />
            <AlertTitle>{t.common.offline}</AlertTitle>
          </Alert>
        </div>
      )}
    </div>
  );
}
