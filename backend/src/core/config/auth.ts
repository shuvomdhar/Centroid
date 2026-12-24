import { betterAuth } from "better-auth";
import { prismaAdapter } from "@better-auth/prisma-adapter";
import prisma from "@core/config/prisma";
import AccountStatusService from "@modules/Auth/services/account-status.service";
import {
  backendUrl,
  frontendOrigins,
  isProduction,
} from "@core/config/environment";

const secret = process.env.BETTER_AUTH_SECRET;

if (!secret) {
  throw new Error(
    "BETTER_AUTH_SECRET is not set. Generate one with `openssl rand -hex 32` and add it to .env."
  );
}

const configuredSameSite = (
  process.env.AUTH_COOKIE_SAME_SITE || (isProduction ? "none" : "lax")
).toLowerCase();
const sameSite: "none" | "lax" | "strict" =
  configuredSameSite === "none" ||
  configuredSameSite === "strict" ||
  configuredSameSite === "lax"
    ? configuredSameSite
    : isProduction
      ? "none"
      : "lax";

/**
 * Render/Vercel proxy the request. Only trust forwarded headers in
 * production, where the service is not reachable directly.
 */
const cookieDomain = process.env.AUTH_COOKIE_DOMAIN?.trim();

/**
 * Better Auth is the single source of truth for identity and sessions.
 * Only email/password is enabled for now. Google OAuth, OTP/magic links and
 * password reset are intentionally not configured yet.
 *
 * Cross-site deployment note: the Vercel frontend and Render API are different
 * sites. Session cookies therefore use SameSite=None; Secure in production.
 * `Partitioned` keeps them working in browsers that block third-party cookies;
 * the recommended deployment also proxies /api through Vercel (same-origin).
 */
export const auth = betterAuth({
  appName: "Centroid",
  baseURL: backendUrl,
  basePath: "/api/auth",
  secret,
  trustedOrigins: frontendOrigins,
  database: prismaAdapter(prisma as any, {
    // Prisma 7 generates the client into src/generated/prisma, so the
    // adapter's nominal @prisma/client type does not line up structurally.
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    requireEmailVerification: false,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  session: {
    // A sign-in is valid for exactly 30 days. updateAge equals expiresIn on
    // purpose: Better Auth extends a session once `updateAge` has passed, so a
    // shorter value would keep active users signed in forever. With them equal,
    // the expiry is never extended and everyone signs in again after 30 days.
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24 * 30,
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60,
    },
  },
  advanced: {
    database: {
      // Integer auto-increment primary keys everywhere; no UUIDs.
      generateId: "serial",
    },
    useSecureCookies: isProduction,
    trustedProxyHeaders: isProduction,
    defaultCookieAttributes: {
      httpOnly: true,
      path: "/",
      secure: isProduction,
      sameSite,
      ...(isProduction ? { partitioned: true } : {}),
      ...(cookieDomain ? { domain: cookieDomain } : {}),
    },
    ipAddress: {
      // `clientIpMiddleware` resolves exactly one trusted address (Cloudflare,
      // the secret-verified Vercel proxy, or the direct socket) and writes it
      // here. Reading X-Forwarded-For directly fails behind Render because the
      // chain has multiple values, which Better Auth refuses without CIDRs.
      ipAddressHeaders: ["x-centroid-client-ip"],
    },
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          await AccountStatusService.markActive(Number(user.id));
        },
      },
    },
    session: {
      create: {
        before: async (session) => {
          return !(await AccountStatusService.isArchived(Number(session.userId)));
        },
        after: async (session) => {
          // Covers both sign-up (auto sign-in) and later sign-ins.
          await AccountStatusService.markActive(Number(session.userId));
        },
      },
      delete: {
        after: async (session) => {
          await AccountStatusService.markInactive(Number(session.userId));
        },
      },
    },
  },
});
