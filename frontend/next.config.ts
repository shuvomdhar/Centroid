import type { NextConfig } from "next";

const configuredApi = (process.env.NEXT_PUBLIC_API_BASE_URL || "").trim();
const configuredProxy = (process.env.BACKEND_URL || "").trim();
const proxySecret = (process.env.PROXY_SHARED_SECRET || "").trim();

// A Vercel deployment needs at least one of these, otherwise the browser would
// call /api on the Vercel domain with nothing to forward it.
if (process.env.VERCEL && !configuredApi && !configuredProxy) {
  throw new Error(
    "Configure BACKEND_URL (recommended, same-origin proxy) or " +
      "NEXT_PUBLIC_API_BASE_URL (direct cross-origin API) in Vercel."
  );
}

// In proxy mode the backend resolves the visitor from the header this app
// sends. Without the matching secret it cannot trust that header, so fail the
// build instead of silently collapsing everyone into one rate-limit bucket.
if (process.env.VERCEL && configuredProxy && !configuredApi) {
  if (proxySecret.length < 32) {
    throw new Error(
      "Set PROXY_SHARED_SECRET in Vercel to the same 32+ character value " +
        "used by the Render backend (generate one with `openssl rand -hex 32`)."
    );
  }
}

const nextConfig: NextConfig = {
  // Playwright runs its own dev server; a separate distDir avoids Next's
  // single-dev-server lock when a normal dev server is already running.
  distDir: process.env.E2E_RUN ? ".next-e2e" : ".next",
  poweredByHeader: false,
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
  /**
   * The same-origin `/api/*` proxy lives in `proxy.ts` (Next 16's renamed
   * middleware), not in `rewrites()`. It must run in code so it can attach the
   * secret-verified client IP header before forwarding to Render.
   */
};

export default nextConfig;
