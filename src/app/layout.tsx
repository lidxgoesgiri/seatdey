import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Mono, Atkinson_Hyperlegible_Next, Instrument_Serif } from "next/font/google";
import { OfflineBanner } from "@/components/site/offline-banner";
import { SiteFooter } from "@/components/site/site-footer";
import { TopBar } from "@/components/site/top-bar";
import { Toaster } from "@/components/ui/sonner";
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

export const viewport: Viewport = { themeColor: "#f8f6f1", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${atkinson.variable} ${atkinsonMono.variable} ${instrumentSerif.variable} antialiased`}>
      <body>
        {/* Above the body::before grid in globals.css. */}
        <div className="relative z-10 flex min-h-dvh flex-col">
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-control focus:bg-foreground focus:px-4 focus:text-sm focus:text-background"
          >
            Skip to content
          </a>
          <TopBar />
          <OfflineBanner />
          <main id="main" className="flex-1">
            {children}
          </main>
          <SiteFooter />
          <Toaster position="bottom-right" />
        </div>
      </body>
    </html>
  );
}
