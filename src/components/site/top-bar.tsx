import Link from "next/link";
import { SeatGlyph } from "./seat-glyph";

export function TopBar() {
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex h-14 max-w-[1120px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 rounded-lg text-lg font-extrabold tracking-tight">
          <SeatGlyph className="size-6" />
          SeatDey
        </Link>
        <nav aria-label="Main">
          <Link
            href="/sources"
            className="inline-flex min-h-11 items-center rounded-lg px-3 text-[0.9375rem] font-semibold text-muted-foreground transition-colors duration-(--dur-fast) hover:text-foreground"
          >
            Sources
          </Link>
        </nav>
      </div>
    </header>
  );
}
