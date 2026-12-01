import express from "express";
import compression from "compression";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";
import routes from "./router";
import { auth } from "@core/config/auth";
import { errorMiddleware } from "@shared/middleware/error.middleware";
import { timingMiddleware } from "@shared/middleware/timing.middleware";
import { clientIpMiddleware } from "@shared/middleware/clientIp.middleware";
import { createRateLimiter } from "@shared/middleware/rateLimit.middleware";
import {
  frontendOrigins,
  isProduction,
  matchesOrigin,
  trustProxySetting,
} from "@core/config/environment";

const allowedOrigins =
  frontendOrigins.length > 0
    ? frontendOrigins
    : ["http://localhost:3000"];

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

  // Render and Vercel terminate TLS one hop in front of the process. Without
  // this, Express sees the proxy address and secure-cookie/protocol checks see
  // the wrong scheme. Client IPs are resolved separately below.
  app.set("trust proxy", trustProxySetting());
  app.disable("x-powered-by");

  // Resolve one trusted client IP before anything reads it. It overwrites the
  // header Better Auth uses and replaces X-Forwarded-For with a single value,
  // so rate limiting is per device even behind Cloudflare + the Vercel proxy.
  app.use(clientIpMiddleware);

  // Gzip compressible responses (JSON, HTML, etc.).
  app.use(compression());

  app.use(
    cors({
      origin: (origin, callback) => {
        // Same-origin and non-browser requests have no Origin header.
        if (!origin) return callback(null, true);
        const allowed = allowedOrigins.some((pattern) =>
          matchesOrigin(origin, pattern)
        );
        return callback(null, allowed);
      },
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      // The PDF statement exposes its filename; the client should be able to
      // read it when calling the API cross-origin.
      exposedHeaders: ["Content-Disposition", "Retry-After"],
      maxAge: 86_400,
      optionsSuccessStatus: 204,
    })
  );

  // Baseline brute-force / registration-abuse protection. Better Auth owns
  // the request body, so no body parser runs here.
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

  if (isProduction) {
    // Keep a single startup line so Render logs show the effective mode.
    console.log(
      `[config] production mode | trusted origins: ${allowedOrigins.join(", ")}`
    );
  }

  return app;
}
