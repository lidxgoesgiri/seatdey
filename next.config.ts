import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
