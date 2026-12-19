"use client";

import { CircleAlert, CircleHelp, RefreshCw, TriangleAlert } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

type ErrorStateProps = {
  tone?: "fail" | "risk" | "unknown";
  title: string;
  message: string;
  onRetry?: () => void;
  retryAfterSeconds?: number;
  fallback?: ReactNode;
};

const ICON = { fail: CircleAlert, risk: TriangleAlert, unknown: CircleHelp };

/** A request that failed: what happened, a retry when trying again can help, and a way round it. */
export function ErrorState(props: ErrorStateProps) {
  // Each new error starts its own countdown.
  return <ErrorAlert key={`${props.message}|${props.retryAfterSeconds ?? 0}`} {...props} />;
}

function ErrorAlert({ tone = "fail", title, message, onRetry, retryAfterSeconds = 0, fallback }: ErrorStateProps) {
  const [wait, setWait] = useState(retryAfterSeconds);
  useEffect(() => {
    if (wait <= 0) return;
    const tick = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(tick);
  }, [wait]);
  const Icon = ICON[tone];

  return (
    <Alert variant={tone}>
      <Icon aria-hidden />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{message}</AlertDescription>
      {(onRetry || fallback) && (
        <div className="col-start-2 mt-3 flex flex-wrap items-center gap-2">
          {onRetry && (
            // The alert is announced once; a number that changes every second stays out of it.
            <Button variant="secondary" onClick={onRetry} disabled={wait > 0} aria-live="off" className="disabled:opacity-80">
              <RefreshCw aria-hidden />
              {wait > 0 ? `Try again in ${wait}s` : "Try again"}
            </Button>
          )}
          {fallback}
        </div>
      )}
    </Alert>
  );
}
