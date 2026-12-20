import Link from "next/link";
import { Logo } from "./logo";
import { TopBarFrame, TopBarNav } from "./top-bar-client";

// Stays a server component: only the scroll border, the nav and the theme and language toggles ship JavaScript.
export function TopBar() {
  return (
    <TopBarFrame>
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <Link href="/" className="inline-flex min-h-11 items-center rounded-control">
          <Logo />
          <span className="sr-only">SeatDey</span>
        </Link>
        <TopBarNav />
      </div>
    </TopBarFrame>
  );
}
