import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Mono, Atkinson_Hyperlegible_Next, Instrument_Serif } from "next/font/google";
import { Providers } from "@/components/providers";
import { OfflineBanner } from "@/components/site/offline-banner";
import { SiteFooter } from "@/components/site/site-footer";
import { TopBar } from "@/components/site/top-bar";
import { SkipLink } from "@/components/site/top-bar-client";
import { loadDataset } from "@/data/load";
import { requirementStatus, sourcesRead } from "@/lib/catalog";
import "./globals.css";

// One superfamily built to keep look-alike characters apart (grades like B3, C6, E8). PRD §6.3.
// next/font has no fallback metrics for these families, so the fallback stacks are explicit.
const atkinson = Atkinson_Hyperlegible_Next({
  variable: "--font-atkinson",
  subsets: ["latin"],
  display: "swap",
  adjustFontFallback: false,
  fallback: ["system-ui", "Segoe UI", "Roboto", "Arial", "sans-serif"],
});
const atkinsonMono = Atkinson_Hyperlegible_Mono({
  variable: "--font-atkinson-mono",
  subsets: ["latin"],
  display: "swap",
  adjustFontFallback: false,
  fallback: ["ui-monospace", "Cascadia Mono", "Roboto Mono", "monospace"],
});
// Display headings only (1.5rem and up). next/font has metrics for this family, so the fallback is size-adjusted.
const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
});

export const metadata: Metadata = {
  // Absolute URLs for the OG image; Vercel sets VERCEL_PROJECT_PRODUCTION_URL in its builds.
  metadataBase: new URL(process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
  title: { default: "SeatDey — check your course before JAMB registration closes", template: "%s · SeatDey" },
  description:
    "Check your UTME subjects, O'level grades and score against published requirements for Nigerian universities. Free, no sign-up.",
  twitter: { card: "summary_large_image" },
};

// The light --background: the app is light whatever the OS says until the visitor picks dark, and Providers then sets
// the dark one, so the browser bar always matches the page.
export const viewport: Viewport = {
  themeColor: "#f8f6f1",
  viewportFit: "cover",
};

// Paints a stored dark theme before first paint (same key as Providers, which keeps html.dark in sync after hydration).
// The stylesheet loads before this inline script runs, so the browser bar takes the dark --background from it.
const THEME_SCRIPT = `try{if(localStorage.getItem("seatdey.theme")==="dark"){var d=document.documentElement,m=document.querySelector('meta[name="theme-color"]');d.classList.add("dark");if(m)m.content=getComputedStyle(d).getPropertyValue("--background").trim()||m.content}}catch(e){}`;

/** The footer's coverage numbers, counted here on the server; SiteFooter is a client component so it can follow the language. */
function footerFacts() {
  const data = loadDataset();
  const statuses = data.institutions.flatMap((i) => i.programmes).map((p) => requirementStatus(p.requirement));
  return {
    readOn: sourcesRead(data),
    verified: statuses.filter((s) => s === "Verified").length,
    total: statuses.filter((s) => s !== "Can't tell").length,
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The theme script and Providers change html's class and lang after the server render.
    <html lang="en" suppressHydrationWarning className={`${atkinson.variable} ${atkinsonMono.variable} ${instrumentSerif.variable} antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        {/* Above the body::before grid in globals.css. */}
        <div className="relative z-10 flex min-h-dvh flex-col">
          <Providers>
            <SkipLink />
            <TopBar />
            <OfflineBanner />
            <main id="main" className="flex-1">
              {children}
            </main>
            <SiteFooter {...footerFacts()} />
          </Providers>
        </div>
      </body>
    </html>
  );
}
