"use client"; // Error boundaries must be Client Components

import Link from "next/link";

// Next 16 passes `retry` (not the older `reset`); see node_modules/next/dist/docs/.../file-conventions/error.md.
export default function Error({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="mx-auto max-w-[680px] px-4 py-16 text-center">
      <h1 className="text-title">Something broke on our side.</h1>
      <p className="mt-2 text-muted-foreground">Try again, or start a new check.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => retry()} className="inline-flex min-h-11 items-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary-hover">
          Try again
        </button>
        <Link href="/check" className="inline-flex min-h-11 items-center rounded-lg border border-input bg-card px-5 font-semibold hover:bg-accent">
          Start a new check
        </Link>
      </div>
    </div>
  );
}
