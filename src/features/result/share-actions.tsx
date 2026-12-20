"use client";

import { Info, Link2, Share2 } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/components/providers";
import { Button } from "@/components/ui/button";

export function ShareActions({ url, message }: { url: string; message: string }) {
  const { t } = useApp();
  const s = t.result.share;
  const nativeShare = typeof navigator !== "undefined" && "share" in navigator;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      toast.success(s.copied);
    } catch {
      toast.error(s.copyFailed);
    }
  }

  return (
    <div>
      {/* Not a lock: the link isn't protected, it carries the answers to whoever opens it. */}
      <p className="mb-3 flex max-w-[60ch] items-start gap-2 text-sm text-muted-foreground">
        <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
        {s.privacy}
      </p>
      <div className="flex flex-wrap gap-3">
        {nativeShare ? (
          <Button size="touch" onClick={() => navigator.share({ text: message, url }).catch(() => undefined)}>
            <Share2 aria-hidden /> {s.share}
          </Button>
        ) : (
          <Button size="touch" asChild>
            <a href={`https://wa.me/?text=${encodeURIComponent(`${message} ${url}`)}`} target="_blank" rel="noreferrer">
              <Share2 aria-hidden /> {s.whatsapp}
              <span className="sr-only"> {t.common.opensInNewTab}</span>
            </a>
          </Button>
        )}
        <Button size="touch" variant="secondary" onClick={copy}>
          <Link2 aria-hidden /> {s.copy}
        </Button>
      </div>
    </div>
  );
}
