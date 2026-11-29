import express from "express";
import compression from "compression";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";
import routes from "./router";
import { auth } from "@core/config/auth";
import { errorMiddleware } from "@shared/middleware/error.middleware";
import { timingMiddleware } from "@shared/middleware/timing.middleware";
import { createRateLimiter } from "@shared/middleware/rateLimit.middleware";

const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

// Integration tests create many users from one IP; deterministic tests are
// more valuable there. Production and local dev are always rate limited.
const skipRateLimitInTests = () =>
  process.env.VITEST === "true" || process.env.NODE_ENV === "test";

const signInLimiter = createRateLimiter({
  prefix: "auth-sign-in",
  windowMs: 15 * 60 * 1000,
  max: 10,
  skip: skipRateLimitInTests,
});

const signUpLimiter = createRateLimiter({
  prefix: "auth-sign-up",
  windowMs: 60 * 60 * 1000,
  max: 60,
  skip: skipRateLimitInTests,
});

export function createApp() {
  const app = express();

  // Gzip compressible responses (JSON, HTML, etc.).
  app.use(compression());

  app.use(
    cors({
      origin: (origin, callback) => {
        // Same-origin and non-browser requests have no Origin header.
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    })
  );

  // Baseline brute-force / registration-abuse protection. Keyed by socket IP
  // only: Better Auth owns the request body, so no body parser runs here.
  app.use("/api/auth/sign-in/email", signInLimiter);
  app.use("/api/auth/sign-up/email", signUpLimiter);

  // Better Auth owns /api/auth/*. It must be mounted before body parsers
  // because express.json() consumes the request stream it needs.
  app.all("/api/auth/*splat", toNodeHandler(auth));

  app.use(express.json({ limit: "1mb" }));

  // Attaches a per-request timing object and AsyncLocalStorage context.
  app.use(timingMiddleware);

  app.use("/api", routes);

  // Must be registered last.
  app.use(errorMiddleware);

  return app;
}
