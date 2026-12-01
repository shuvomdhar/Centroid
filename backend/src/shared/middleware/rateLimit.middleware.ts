import { Request, Response, NextFunction } from "express";
import ResponseHandler from "@utils/handlers/response.handlers";

interface RateLimitOptions {
  /** Unique name for this limiter, used as part of the bucket key. */
  prefix: string;
  /** Window length in milliseconds. */
  windowMs: number;
  /** Requests allowed per key within the window. */
  max: number;
  /** Optional key override (defaults to the socket IP). */
  keyFn?: (req: Request) => string;
  /** Optional bypass, used to keep integration tests deterministic. */
  skip?: (req: Request) => boolean;
}

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

// Bound memory use for long-running processes with many distinct clients.
function pruneExpired(now: number): void {
  if (buckets.size < 1000) return;

  for (const [key, bucket] of buckets) {
    if (now >= bucket.resetAt) buckets.delete(key);
  }
}

/**
 * Small in-process fixed-window limiter. Intended as a baseline safeguard for
 * auth endpoints in a single-instance deployment; a shared store (Redis) is
 * required before scaling to multiple instances.
 */
export function createRateLimiter(options: RateLimitOptions) {
  const { prefix, windowMs, max, keyFn, skip } = options;

  return (req: Request, res: Response, next: NextFunction): any => {
    if (skip?.(req)) return next();

    // `req.clientIp` is the single trusted address resolved before routing, so
    // every device keeps its own bucket behind Cloudflare and the Vercel proxy.
    const clientKey =
      keyFn?.(req) ?? req.clientIp ?? req.ip ?? req.socket.remoteAddress ?? "unknown";
    const key = `${prefix}:${clientKey}`;
    const now = Date.now();

    pruneExpired(now);

    let bucket = buckets.get(key);
    if (!bucket || now >= bucket.resetAt) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }

    bucket.count += 1;

    if (bucket.count > max) {
      const retryAfter = Math.max(
        1,
        Math.ceil((bucket.resetAt - now) / 1000)
      );
      res.setHeader("Retry-After", String(retryAfter));

      return ResponseHandler.sendError(
        res,
        "Too many requests",
        null,
        "RATE_LIMITED",
        429
      );
    }

    return next();
  };
}

/** Test helper: drops all in-memory buckets. */
export function clearRateLimits(): void {
  buckets.clear();
}
