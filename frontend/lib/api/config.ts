/**
 * Public API base URL. No secrets or session tokens belong in this value.
 *
 * Two supported production modes:
 * 1. Same-origin proxy (recommended): leave NEXT_PUBLIC_API_BASE_URL empty and
 *    set BACKEND_URL in Vercel. next.config.ts proxies /api/* to the backend,
 *    so session cookies are first-party on the Vercel domain.
 * 2. Direct API: set NEXT_PUBLIC_API_BASE_URL to the public backend URL. The
 *    backend uses SameSite=None; Secure cookies for this cross-site case.
 */
const configuredBaseUrl = (
  process.env.NEXT_PUBLIC_API_BASE_URL || ""
)
  .trim()
  .replace(/\/+$/, "");

const developmentFallback = "http://localhost:5000";

export const API_BASE_URL =
  configuredBaseUrl ||
  (process.env.NODE_ENV === "production" ? "" : developmentFallback);
