"use client"; // Error boundaries must be Client Components

import Link from "next/link";
import { useApp } from "@/components/providers";
import { ScrambleText } from "@/components/site/scramble-text";
import { Button } from "@/components/ui/button";

// Next 16 passes `retry` (not the older `reset`); see node_modules/next/dist/docs/.../file-conventions/error.md.
export default function Error({ retry }: { error: unknown; retry: () => void }) {
  const { t } = useApp();
  const copy = t.common.error;
  return (
    <div className="px-4 py-16 sm:py-24">
      <div className="mx-auto max-w-lg rounded-card border bg-card p-8 text-center">
        <h1 className="text-title">
          <ScrambleText text={copy.title} />
        </h1>
        <p className="mt-2 text-muted-foreground">{copy.body}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button onClick={() => retry()}>{copy.retry}</Button>
          <Button asChild variant="secondary">
            <Link href="/check">{copy.newCheck}</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
