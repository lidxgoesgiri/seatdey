"use client";

import { Menu, Moon, Sun } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useApp } from "@/components/providers";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n";
import { cn } from "@/lib/utils";

const CURRENT = "text-foreground underline decoration-primary decoration-2 underline-offset-[6px]";
const MENU_ID = "site-menu";
const LOCALES: Locale[] = ["en", "pcm"];

type MenuModule = typeof import("./top-bar-menu");
let menuModule: Promise<MenuModule> | undefined;
// The sheet brings Radix Dialog (about 10 KB gzip), so it loads when someone reaches for Menu, not with every page.
const loadMenu = () =>
  (menuModule ??= import("./top-bar-menu").catch((error) => {
    menuModule = undefined;
    throw error;
  }));

/** The first stop for keyboard users; it shows only while focused. */
export function SkipLink() {
  const { t } = useApp();
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-control focus:bg-foreground focus:px-4 focus:text-sm focus:text-background"
    >
      {t.common.skipToContent}
    </a>
  );
}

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

/** EN or Pidgin, as two pressed/unpressed buttons. Each 38px pill's hit area reaches 44px over the group's padding and border. */
function LanguageToggle({ className }: { className?: string }) {
  const { locale, setLocale, t } = useApp();
  return (
    <div
      role="group"
      aria-label={t.common.header.language}
      className={cn("inline-flex h-11 gap-0.5 rounded-control border border-border bg-background p-0.5", className)}
    >
      {LOCALES.map((value) => (
        <button
          key={value}
          type="button"
          aria-pressed={locale === value}
          onClick={() => setLocale(value)}
          className="relative inline-flex min-w-11 items-center justify-center rounded-[4px] border border-transparent px-2.5 text-sm font-medium text-muted-foreground transition-[background-color,border-color,color] duration-(--dur-fast) ease-out after:absolute after:inset-x-0 after:-inset-y-1 hover:text-foreground aria-pressed:border-border aria-pressed:bg-card aria-pressed:text-foreground"
        >
          {t.common.header.languages[value]}
        </button>
      ))}
    </div>
  );
}

/** Light or dark; the name says what a press does. */
function ThemeToggle() {
  const { theme, toggleTheme, t } = useApp();
  const dark = theme === "dark";
  const Icon = dark ? Sun : Moon;
  return (
    <Button type="button" variant="ghost" size="icon" onClick={toggleTheme}>
      <Icon aria-hidden className="size-5" strokeWidth={1.75} />
      <span className="sr-only">{dark ? t.common.header.lightMode : t.common.header.darkMode}</span>
    </Button>
  );
}

/** Links, the toggles and the Check button (hidden on /check itself); on phones the links and the language move into a sheet behind a menu button. */
export function TopBarNav() {
  const { t } = useApp();
  const header = t.common.header;
  const links = [
    { href: "/sources", label: header.sources },
    { href: "/#faq", label: header.faq },
  ];
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState<MenuModule>();
  const trigger = useRef<HTMLButtonElement>(null);
  // Starts on press or focus, so the sheet is usually ready by the click; a failed load leaves the menu closed.
  const prefetch = () => loadMenu().then(setMenu, () => setOpen(false));
  // Only /sources can be the current page; /#faq is a place on the home page.
  const current = (href: string) => (pathname === href ? "page" : undefined);
  return (
    <nav aria-label={header.navLabel}>
      <ul className="flex items-center gap-1 md:gap-2">
        {links.map(({ href, label }) => (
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
        <li className="hidden md:ml-2 md:block">
          <LanguageToggle />
        </li>
        <li>
          <ThemeToggle />
        </li>
        {pathname !== "/check" && (
          <li className="md:ml-1">
            <Button asChild size="sm">
              <Link href="/check">{header.check}</Link>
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
            <span className="sr-only">{header.menu}</span>
          </Button>
          {menu && (
            <menu.TopBarMenu id={MENU_ID} open={open} onOpenChange={setOpen} trigger={trigger} footer={<LanguageToggle className="self-start" />}>
              {links.map(({ href, label }) => (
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
