import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Playwright runs its own dev server; a separate distDir avoids Next's
  // single-dev-server lock when a normal dev server is already running.
  distDir: process.env.E2E_RUN ? ".next-e2e" : ".next",
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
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
