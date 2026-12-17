import Link from "next/link";
import { loadDataset } from "@/data/load";

export function SiteFooter() {
  const { dataVersion } = loadDataset();
  return (
    <footer className="mt-16 border-t border-border">
      <div className="mx-auto flex max-w-[1120px] flex-col gap-3 px-4 py-8 text-sm text-muted-foreground sm:px-6 lg:px-8">
        <p className="max-w-[65ch]">
          SeatDey checks published minimums. It is not an admission offer and it is not affiliated with JAMB. Always confirm on{" "}
          <a href="https://ibass.jamb.gov.ng" target="_blank" rel="noreferrer" className="font-semibold text-primary underline-offset-4 hover:underline">
            JAMB IBASS<span className="sr-only"> (opens in new tab)</span>
          </a>
          .
        </p>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <Link href="/sources" className="font-semibold text-primary underline-offset-4 hover:underline">
            Sources and coverage
          </Link>
          <span className="font-mono text-xs">data {dataVersion}</span>
        </p>
      </div>
    </footer>
  );
}
