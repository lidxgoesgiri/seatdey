import Link from "next/link";
import { loadDataset } from "@/data/load";
import { sourcesRead } from "@/lib/catalog";

const REPO = "https://github.com/lidxgoesgiri/seatdey";
const linkClass = "font-semibold text-primary underline-offset-4 hover:underline";

export function SiteFooter() {
  const data = loadDataset();
  const readOn = sourcesRead(data);
  return (
    <footer className="mt-16 border-t border-border">
      <div className="mx-auto max-w-[1120px] px-4 pt-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 text-[0.9375rem] md:grid-cols-3">
          <section aria-labelledby="footer-what">
            <h2 id="footer-what" className="font-semibold">
              What SeatDey is
            </h2>
            <p className="mt-2 text-muted-foreground">
              A free check of published minimums before JAMB registration closes. It is not an admission offer, and it is not affiliated with JAMB or any
              university. Always confirm on{" "}
              <a href="https://ibass.jamb.gov.ng" target="_blank" rel="noreferrer" className={linkClass}>
                JAMB IBASS<span className="sr-only"> (opens in new tab)</span>
              </a>
              .
            </p>
          </section>
          <section aria-labelledby="footer-rules">
            <h2 id="footer-rules" className="font-semibold">
              Where the rules come from
            </h2>
            <p className="mt-2 text-muted-foreground">
              JAMB IBASS brochures and university admission notices, each checked against a second source{readOn && `, read ${readOn}`}. Every result line
              links to its source.
            </p>
            <p className="mt-2 flex flex-wrap gap-x-4">
              <Link href="/sources" className={`inline-flex min-h-11 items-center ${linkClass}`}>
                Sources and coverage
              </Link>
              <a href={`${REPO}/issues/new`} target="_blank" rel="noreferrer" className={`inline-flex min-h-11 items-center ${linkClass}`}>
                Report a mistake<span className="sr-only"> (opens in new tab)</span>
              </a>
            </p>
          </section>
          <section aria-labelledby="footer-data">
            <h2 id="footer-data" className="font-semibold">
              Your answers
            </h2>
            <p className="mt-2 text-muted-foreground">
              The check runs in your browser, and SeatDey stores nothing you enter. A typed message is sent once so it can be read. A shared link carries your
              answers inside the link itself.
            </p>
          </section>
        </div>
        <p className="mt-8 max-w-[90ch] text-sm text-muted-foreground">
          Built with open-source software: Next.js, React, Tailwind CSS, Radix UI, shadcn/ui, Aceternity UI, Motion, Vaul, cmdk, Lucide, Sonner and Zod. Type: Atkinson Hyperlegible
          Next and Mono by the Braille Institute.{" "}
          <a href={REPO} target="_blank" rel="noreferrer" className={linkClass}>
            Code on GitHub<span className="sr-only"> (opens in new tab)</span>
          </a>{" "}
          · <span className="font-mono text-xs">data {data.dataVersion}</span>
        </p>
        <p aria-hidden className="mt-6 select-none text-[clamp(3.5rem,16vw,10rem)] font-extrabold leading-[0.8] tracking-tighter text-foreground/[0.06]">
          SeatDey
        </p>
      </div>
    </footer>
  );
}
