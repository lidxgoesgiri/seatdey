"use client";

import Link from "next/link";
import { useApp } from "@/components/providers";
import { ScrambleText } from "@/components/site/scramble-text";
import { formatTemplate } from "@/i18n";
import { FooterWordmark } from "./footer-wordmark";

const REPO = "https://github.com/lidxgoesgiri/seatdey";
const linkClass = "font-medium text-primary underline underline-offset-4 hover:decoration-2";
const rowLinkClass = `inline-flex min-h-11 items-center ${linkClass}`;

/** The footer. layout.tsx counts the courses on the server; this only puts the numbers into the reader's language. */
export function SiteFooter({ readOn, verified, total }: { readOn?: string; verified: number; total: number }) {
  const { t } = useApp();
  const f = t.common.footer;
  const newTab = <span className="sr-only"> {t.common.opensInNewTab}</span>;
  const [beforeIbass, afterIbass] = f.whatBody.split("{ibass}");
  return (
    // The page grid fades out behind the footer, so the wordmark sits on plain paper.
    <footer className="mt-16 border-t border-border bg-linear-to-b from-transparent via-background/75 to-background">
      <div className="mx-auto max-w-6xl px-4 pt-10 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-10">
        <div className="grid gap-8 text-sm text-muted-foreground md:grid-cols-3 md:gap-10">
          <section aria-labelledby="footer-what">
            <h2 id="footer-what" className="font-medium text-foreground">
              <ScrambleText text={f.whatTitle} />
            </h2>
            <p className="mt-2">
              {beforeIbass}
              <a href="https://ibass.jamb.gov.ng" target="_blank" rel="noreferrer" className={linkClass}>
                {f.ibass}
                {newTab}
              </a>
              {afterIbass}
            </p>
          </section>
          <section aria-labelledby="footer-rules">
            <h2 id="footer-rules" className="font-medium text-foreground">
              <ScrambleText text={f.rulesTitle} />
            </h2>
            <p className="mt-2">
              {readOn ? formatTemplate(f.rulesRead, { date: readOn }) : f.rulesUndated} {formatTemplate(f.rulesCount, { verified, total })}
            </p>
          </section>
          <section aria-labelledby="footer-data">
            <h2 id="footer-data" className="font-medium text-foreground">
              <ScrambleText text={f.answersTitle} />
            </h2>
            <p className="mt-2">{f.answersBody}</p>
          </section>
        </div>
        {/* Only links here: the credits live in the README, the write-up the event asks for. */}
        <div className="mt-10 flex flex-wrap items-center gap-x-6 border-t border-border pt-3 text-xs">
          <Link href="/sources" className={rowLinkClass}>
            {f.sourcesLink}
          </Link>
          <a href={`${REPO}/issues/new`} target="_blank" rel="noreferrer" className={rowLinkClass}>
            {f.reportMistake}
            {newTab}
          </a>
          <a href={REPO} target="_blank" rel="noreferrer" className={rowLinkClass}>
            {f.code}
            {newTab}
          </a>
        </div>
        <FooterWordmark />
      </div>
    </footer>
  );
}
