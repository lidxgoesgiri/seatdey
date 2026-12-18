"use client"; // Error boundaries must be Client Components

import Link from "next/link";
import { Button } from "@/components/ui/button";

// Next 16 passes `retry` (not the older `reset`); see node_modules/next/dist/docs/.../file-conventions/error.md.
export default function Error({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="mx-auto max-w-[680px] px-4 py-16 text-center">
      <h1 className="text-title">Something broke on our side.</h1>
      <p className="mt-2 text-muted-foreground">Try again, or start a new check.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button size="touch" className="px-5" onClick={() => retry()}>
          Try again
        </Button>
        <Button asChild size="touch" variant="outline" className="px-5">
          <Link href="/check">Start a new check</Link>
        </Button>
      </div>
    </div>
  );
}
