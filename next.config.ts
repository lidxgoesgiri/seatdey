import type { NextConfig } from "next";

// No third-party scripts, fonts or APIs: everything loads from this origin. Pages stay static, so scripts are
// allowed inline instead of by nonce; React's dev tooling also needs eval in development.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

// Vercel's CDN answers cached pages and static files with `Access-Control-Allow-Origin: *`; nothing here is meant to be read by other sites.
const origin = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000";

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()" },
          { key: "Access-Control-Allow-Origin", value: origin },
        ],
      },
    ];
  },
  // Keep `next dev` from writing generated files into the project root.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // API routes read data/*.json with fs at runtime; file tracing can't see those reads, so ship the files explicitly.
  outputFileTracingIncludes: { "/api/*": ["./data/**/*.json"] },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
