import Link from "next/link";
import { SeatGlyph } from "./seat-glyph";

const link =
  "inline-flex min-h-11 items-center rounded-lg px-2.5 text-[0.9375rem] font-semibold text-muted-foreground transition-colors duration-(--dur-fast) hover:text-foreground sm:px-3";

export function TopBar() {
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex h-14 max-w-[1120px] items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <Link href="/" className="inline-flex min-h-11 items-center gap-2 rounded-lg text-lg font-extrabold tracking-tight">
            <SeatGlyph className="size-6" />
            SeatDey
          </Link>
          <span className="hidden text-sm text-muted-foreground md:inline">Free · no sign-up</span>
        </div>
        <nav aria-label="Main">
          <ul className="flex items-center gap-0.5 sm:gap-1">
            <li>
              <Link href="/sources" className={link}>
                Sources
              </Link>
            </li>
            <li>
              <Link href="/#faq" className={link}>
                FAQ
              </Link>
            </li>
            <li>
              <Link
                href="/check"
                className="ml-1 inline-flex min-h-11 items-center rounded-lg bg-primary px-3.5 text-[0.9375rem] font-semibold text-primary-foreground transition-colors duration-(--dur-fast) hover:bg-primary-hover"
              >
                Check
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
