import { betterAuth } from "better-auth";
import { prismaAdapter } from "@better-auth/prisma-adapter";
import prisma from "@core/config/prisma";
import AccountStatusService from "@modules/Auth/services/account-status.service";

const frontendOrigins = (process.env.FRONTEND_URL || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const backendUrl =
  process.env.BETTER_AUTH_URL ||
  process.env.BACKEND_URL ||
  process.env.APP_URL ||
  `http://localhost:${process.env.PORT || 5000}`;

const secret = process.env.BETTER_AUTH_SECRET;

if (!secret) {
  throw new Error(
    "BETTER_AUTH_SECRET is not set. Generate one with `openssl rand -hex 32` and add it to .env."
  );
}

/**
 * Better Auth is the single source of truth for identity and sessions.
 * Only email/password is enabled for now. Google OAuth, OTP/magic links and
 * password reset are intentionally not configured yet.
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
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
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
