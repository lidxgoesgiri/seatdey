"use client";

import { Link2, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function ShareActions({ url, message }: { url: string; message: string }) {
  const nativeShare = typeof navigator !== "undefined" && "share" in navigator;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy. Long-press the address bar to copy the link.");
    }
  }

  return (
    <div className="flex flex-wrap gap-3">
      {nativeShare ? (
        <Button size="lg" className="min-h-11" onClick={() => navigator.share({ text: message, url }).catch(() => undefined)}>
          <Share2 aria-hidden /> Share
        </Button>
      ) : (
        <Button size="lg" className="min-h-11" asChild>
          <a href={`https://wa.me/?text=${encodeURIComponent(`${message} ${url}`)}`} target="_blank" rel="noreferrer">
            <Share2 aria-hidden /> Share on WhatsApp<span className="sr-only"> (opens in new tab)</span>
          </a>
        </Button>
      )}
      <Button size="lg" variant="outline" className="min-h-11" onClick={copy}>
        <Link2 aria-hidden /> Copy link
      </Button>
    </div>
  );
}
