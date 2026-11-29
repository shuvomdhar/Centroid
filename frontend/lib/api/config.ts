/**
 * Public API base URL. No secrets or session tokens belong in this value.
 * Override with NEXT_PUBLIC_API_BASE_URL for staging/production builds.
 */
const DEFAULT_BASE_URL = "http://localhost:5000";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL || DEFAULT_BASE_URL
).replace(/\/+$/, "");
