import Link from "next/link";
import { Logo } from "./logo";
import { TopBarFrame, TopBarNav } from "./top-bar-client";

const NOTE = "Free · no sign-up";

// Stays a server component: only the scroll border and the pathname-aware nav ship JavaScript.
export function TopBar() {
  return (
    <TopBarFrame>
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <Link href="/" className="inline-flex min-h-11 items-center rounded-control">
            <Logo />
            <span className="sr-only">SeatDey</span>
          </Link>
          <span className="hidden text-sm text-muted-foreground md:inline">{NOTE}</span>
        </div>
        <TopBarNav note={NOTE} />
      </div>
    </TopBarFrame>
  );
}
