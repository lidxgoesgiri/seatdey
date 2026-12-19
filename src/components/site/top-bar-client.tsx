"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/sources", label: "Sources" },
  { href: "/#faq", label: "FAQ" },
];
const CURRENT = "text-foreground underline decoration-primary decoration-2 underline-offset-[6px]";
const MENU_ID = "site-menu";

type MenuModule = typeof import("./top-bar-menu");
let menuModule: Promise<MenuModule> | undefined;
// The sheet brings Radix Dialog (about 10 KB gzip), so it loads when someone reaches for Menu, not with every page.
const loadMenu = () =>
  (menuModule ??= import("./top-bar-menu").catch((error) => {
    menuModule = undefined;
    throw error;
  }));

/** The sticky header. Its bottom border appears once the page has scrolled more than 24px; no re-render, only an attribute. */
export function TopBarFrame({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const header = ref.current;
    if (!header) return;
    const onScroll = () => header.toggleAttribute("data-scrolled", window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <header
      ref={ref}
      className="sticky top-0 z-40 border-b border-transparent bg-background transition-[border-color] duration-(--dur-fast) ease-standard data-scrolled:border-border"
    >
      {children}
    </header>
  );
}

/** Links and the Check button (hidden on /check itself); on phones the links move into a sheet behind a menu button. */
export function TopBarNav({ note }: { note: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState<MenuModule>();
  const trigger = useRef<HTMLButtonElement>(null);
  // Starts on press or focus, so the sheet is usually ready by the click; a failed load leaves the menu closed.
  const prefetch = () => loadMenu().then(setMenu, () => setOpen(false));
  // Only /sources can be the current page; /#faq is a place on the home page.
  const current = (href: string) => (pathname === href ? "page" : undefined);
  return (
    <nav aria-label="Main">
      <ul className="flex items-center gap-1 md:gap-2">
        {LINKS.map(({ href, label }) => (
          <li key={href} className="hidden md:block">
            <Link
              href={href}
              aria-current={current(href)}
              className={cn(
                "inline-flex min-h-11 min-w-11 items-center justify-center rounded-control px-2 text-sm text-muted-foreground transition-colors duration-(--dur-fast) hover:text-foreground",
                current(href) && CURRENT,
              )}
            >
              {label}
            </Link>
          </li>
        ))}
        {pathname !== "/check" && (
          <li className="md:ml-2">
            <Button asChild size="sm">
              <Link href="/check">Check</Link>
            </Button>
          </li>
        )}
        <li className="md:hidden">
          <Button
            ref={trigger}
            type="button"
            variant="ghost"
            size="icon"
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-controls={open ? MENU_ID : undefined}
            onPointerDown={prefetch}
            onFocus={prefetch}
            onClick={() => {
              prefetch();
              setOpen(true);
            }}
          >
            <Menu aria-hidden className="size-5" strokeWidth={1.75} />
            <span className="sr-only">Menu</span>
          </Button>
          {menu && (
            <menu.TopBarMenu id={MENU_ID} open={open} onOpenChange={setOpen} trigger={trigger} note={note}>
              {LINKS.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={current(href)}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex min-h-11 items-center rounded-control px-3 text-base transition-colors duration-(--dur-fast) hover:bg-foreground/5",
                      current(href) && CURRENT,
                    )}
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </menu.TopBarMenu>
          )}
        </li>
      </ul>
    </nav>
  );
}
