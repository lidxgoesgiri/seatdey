"use client"; // Reads the visitor's language; the bundle cost is a few lines, as Button and Link already ship with the header.

import Link from "next/link";
import { useApp } from "@/components/providers";
import { ScrambleText } from "@/components/site/scramble-text";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  const { t } = useApp();
  const copy = t.common.notFound;
  return (
    <div className="px-4 py-16 sm:py-24">
      <div className="mx-auto max-w-lg rounded-card border bg-card p-8 text-center">
        <h1 className="text-title">
          <ScrambleText text={copy.title} />
        </h1>
        <p className="mt-2 text-muted-foreground">{copy.body}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href="/check">{copy.check}</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/">{copy.home}</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
