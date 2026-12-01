import "dotenv/config";

/**
 * Central production-safe environment helpers.
 *
 * Everything that reads deployment settings lives here so a trailing slash,
 * a missing URL or a localhost database URL fails fast with a clear message
 * instead of surfacing as a mysterious CORS or database error later.
 */

const truthy = new Set(["1", "true", "yes", "on"]);

export const isTest =
  process.env.NODE_ENV === "test" || process.env.VITEST === "true";

const envName = (
  process.env.APP_ENV ||
  process.env.NODE_ENV ||
  "local"
).toLowerCase();

/**
 * Production behaviour is opt-in through APP_ENV/NODE_ENV. Render also sets
 * RENDER=true, which we treat as production so a forgotten APP_ENV cannot
 * silently downgrade cookies or skip the safety checks.
 */
export const isProduction =
  (envName === "production" ||
    (process.env.RENDER ?? "").toLowerCase() === "true") &&
  !isTest;

export function stripTrailingSlash(value: string): string {
  return value.trim().replace(/\/+$/, "");
}

/**
 * Normalises one origin/pattern. Wildcards are preserved because Better Auth
 * supports them (`https://*.vercel.app`), while `new URL` would reject them.
 */
export function normalizeOrigin(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";

  if (trimmed.includes("*")) return stripTrailingSlash(trimmed).toLowerCase();

  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    return new URL(withScheme).origin.toLowerCase();
  } catch {
    return stripTrailingSlash(trimmed).toLowerCase();
  }
}

export function parseOrigins(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map(normalizeOrigin)
    .filter(Boolean);
}

const fallbackFrontend = isProduction ? "" : "http://localhost:3000";

/** All browser origins allowed to talk to this API. */
export const frontendOrigins = parseOrigins(
  process.env.FRONTEND_URL || fallbackFrontend
);

/** Public URL of this API, used by Better Auth for cookies and callbacks. */
export const backendUrl = stripTrailingSlash(
  process.env.BETTER_AUTH_URL ||
    process.env.BACKEND_URL ||
    process.env.APP_URL ||
    `http://localhost:${process.env.PORT || 5000}`
);

/**
 * Shared secret between the same-origin Vercel proxy and this API. When it
 * matches, the proxy-supplied client IP is trusted; without it every request
 * through the proxy would look like the proxy's own address.
 */
export const proxySharedSecret = (process.env.PROXY_SHARED_SECRET || "").trim();

export const host = isProduction
  ? "0.0.0.0"
  : process.env.HOST || "0.0.0.0";

export const port = Number.parseInt(process.env.PORT || "5000", 10);

/** Express `trust proxy` value. Render/Vercel sit exactly one hop in front. */
export function trustProxySetting(): boolean | number | string {
  const raw = process.env.TRUST_PROXY;
  if (!raw) return isProduction ? 1 : "loopback";
  if (raw === "true") return true;
  if (raw === "false") return false;
  const numeric = Number(raw);
  return Number.isNaN(numeric) ? raw : numeric;
}

/**
 * Returns true when `origin` matches an allowed origin. Supports the exact
 * origins Better Auth accepts plus wildcard patterns for preview domains.
 */
export function matchesOrigin(origin: string, pattern: string): boolean {
  const candidate = normalizeOrigin(origin);
  const expected = normalizeOrigin(pattern);
  if (!expected) return false;
  if (!expected.includes("*")) return candidate === expected;

  const escaped = expected
    .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
    .replace(/\*/g, ".*");
  return new RegExp(`^${escaped}$`, "i").test(candidate);
}

export interface DatabaseConfig {
  connectionString: string;
  host: string;
  port: string;
  database: string;
  /** `undefined` lets pg parse `sslmode` from the URL. */
  ssl?: boolean | { rejectUnauthorized: boolean };
}

function isLoopbackHost(hostname: string): boolean {
  const value = hostname.toLowerCase();
  return (
    value === "localhost" ||
    value === "127.0.0.1" ||
    value === "::1" ||
    value === "[::1]"
  );
}

/**
 * Validates and describes DATABASE_URL without ever returning it for logs.
 * A localhost URL in production is fatal: Render containers cannot reach the
 * developer's machine, which is the usual cause of `ECONNREFUSED :5432`.
 */
export function getDatabaseConfig(): DatabaseConfig {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Add a PostgreSQL connection string."
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(connectionString);
  } catch {
    throw new Error(
      "DATABASE_URL is not a valid URL. Expected postgresql://user:password@host:5432/database"
    );
  }

  if (parsed.protocol !== "postgres:" && parsed.protocol !== "postgresql:") {
    throw new Error(
      `DATABASE_URL must use postgresql:// (received ${parsed.protocol}).`
    );
  }

  const allowLocal =
    truthy.has((process.env.ALLOW_LOCAL_DATABASE || "").toLowerCase()) &&
    !isProduction;

  if (isProduction && isLoopbackHost(parsed.hostname) && !allowLocal) {
    throw new Error(
      [
        `DATABASE_URL points at ${parsed.hostname}, which is only reachable from your own machine.`,
        "On Render, open the PostgreSQL service, copy its External Database URL",
        "(or Internal URL when both services are in the same region) and set it",
        "as DATABASE_URL for the web service.",
      ].join(" ")
    );
  }

  const sslFlag = (process.env.DATABASE_SSL || "").toLowerCase();
  let ssl: DatabaseConfig["ssl"];
  if (sslFlag === "true") ssl = { rejectUnauthorized: false };
  else if (sslFlag === "false") ssl = false;

  return {
    connectionString,
    host: parsed.hostname,
    port: parsed.port || "5432",
    database: parsed.pathname.replace(/^\//, "") || "postgres",
    ssl,
  };
}

/**
 * Fails fast on a production deployment with missing or unsafe settings.
 * Local development only validates the pieces it needs.
 */
export function assertValidEnvironment(): void {
  const problems: string[] = [];

  const secret = process.env.BETTER_AUTH_SECRET ?? "";
  if (secret.length < 32) {
    problems.push(
      "BETTER_AUTH_SECRET must be at least 32 characters (openssl rand -hex 32)."
    );
  }

  const safekeyKey = process.env.SAFEKEY_ENCRYPTION_KEY ?? "";
  if (isProduction && !/^[0-9a-fA-F]{64}$/.test(safekeyKey)) {
    problems.push(
      "SAFEKEY_ENCRYPTION_KEY must be exactly 64 hex characters in production."
    );
  }

  if (isProduction && proxySharedSecret.length < 32) {
    // Not fatal: Cloudflare/forwarded headers still resolve an address. But the
    // same-origin Vercel proxy cannot be trusted, so rate limits may key on the
    // proxy instead of each device until both services share this value.
    console.warn(
      "[config] PROXY_SHARED_SECRET is missing or shorter than 32 characters. " +
        "Set the same value in Vercel and Render (openssl rand -hex 32) so the " +
        "proxy can forward the real client IP."
    );
  }

  try {
    getDatabaseConfig();
  } catch (error) {
    problems.push(error instanceof Error ? error.message : String(error));
  }

  if (isProduction) {
    if (!process.env.BETTER_AUTH_URL?.trim()) {
      problems.push(
        "BETTER_AUTH_URL is required in production (for example https://your-api.onrender.com)."
      );
    }
    if (!process.env.FRONTEND_URL?.trim()) {
      problems.push(
        "FRONTEND_URL is required in production (for example https://your-app.vercel.app)."
      );
    }
    if (!backendUrl.startsWith("https://")) {
      problems.push("BETTER_AUTH_URL must use https:// in production.");
    }
    for (const origin of frontendOrigins) {
      if (!origin.startsWith("https://") && !origin.startsWith("http://")) {
        problems.push(`FRONTEND_URL contains an invalid origin: ${origin}`);
      }
    }
  }

  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    problems.push(`PORT must be a valid TCP port (received "${process.env.PORT}").`);
  }

  if (problems.length > 0) {
    throw new Error(
      [
        "Invalid Centroid configuration:",
        ...problems.map((problem) => `  - ${problem}`),
      ].join("\n")
    );
  }
}
