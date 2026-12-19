import Link from "next/link";
import { loadDataset } from "@/data/load";
import { requirementStatus, sourcesRead } from "@/lib/catalog";
import { FooterWordmark } from "./footer-wordmark";

const REPO = "https://github.com/lidxgoesgiri/seatdey";
const linkClass = "font-medium text-primary underline underline-offset-4 hover:decoration-2";
const rowLinkClass = `inline-flex min-h-11 items-center ${linkClass}`;

export function SiteFooter() {
  const data = loadDataset();
  const readOn = sourcesRead(data);
  const statuses = data.institutions.flatMap((i) => i.programmes).map((p) => requirementStatus(p.requirement));
  const verified = statuses.filter((s) => s === "Verified").length;
  const withRequirements = statuses.filter((s) => s !== "Can't tell").length;
  return (
    <footer className="mt-16 border-t border-border">
      <div className="mx-auto max-w-6xl px-4 pt-10 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-10">
        <div className="grid gap-8 text-sm text-muted-foreground md:grid-cols-3">
          <section aria-labelledby="footer-what">
            <h2 id="footer-what" className="font-medium text-foreground">
              What SeatDey is
            </h2>
            <p className="mt-2">
              A free check of published minimums before JAMB registration closes. It is not an admission offer, and it is not affiliated with JAMB or any
              university. Always confirm on{" "}
              <a href="https://ibass.jamb.gov.ng" target="_blank" rel="noreferrer" className={linkClass}>
                JAMB IBASS<span className="sr-only"> (opens in new tab)</span>
              </a>
              .
            </p>
          </section>
          <section aria-labelledby="footer-rules">
            <h2 id="footer-rules" className="font-medium text-foreground">
              Where the rules come from
            </h2>
            <p className="mt-2">
              JAMB IBASS brochures and university admission notices{readOn && `, read ${readOn}`}. {verified} of {withRequirements} courses are confirmed by
              two official sources; the rest are marked “One source” or “Sources disagree”. Each rule in a result links to its source.
            </p>
          </section>
          <section aria-labelledby="footer-data">
            <h2 id="footer-data" className="font-medium text-foreground">
              Your answers
            </h2>
            <p className="mt-2">
              The check runs in your browser, and SeatDey stores nothing you enter. A typed message is sent once so it can be read. A shared link carries your
              answers inside the link itself.
            </p>
          </section>
        </div>
        <div className="mt-10 flex flex-wrap items-center gap-x-5 border-t border-border pt-6 text-xs">
          <Link href="/sources" className={rowLinkClass}>
            Sources and coverage
          </Link>
          <a href={`${REPO}/issues/new`} target="_blank" rel="noreferrer" className={rowLinkClass}>
            Report a mistake<span className="sr-only"> (opens in new tab)</span>
          </a>
          <a href={REPO} target="_blank" rel="noreferrer" className={rowLinkClass}>
            Code on GitHub<span className="sr-only"> (opens in new tab)</span>
          </a>
          <span className="font-mono text-muted-foreground sm:ml-auto">data {data.dataVersion}</span>
        </div>
        <p className="mt-4 max-w-3xl text-xs leading-relaxed text-muted-foreground">
          Built with open-source software: Next.js, React, Tailwind CSS, Radix UI, shadcn/ui, Motion, Vaul, cmdk, Lucide, Sonner, Zod and the Vercel AI SDK. A
          typed message is read by SeatDey’s own rules, or by Google Gemini or Groq when configured. Type: Atkinson Hyperlegible Next and Mono by the Braille
          Institute, and Instrument Serif.
        </p>
        <FooterWordmark />
      </div>
    </footer>
  );
}
