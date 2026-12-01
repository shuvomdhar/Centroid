import { createHash, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";
import { NextFunction, Request, Response } from "express";
import { proxySharedSecret } from "@core/config/environment";

/**
 * The single header Better Auth (and our own limiter) reads the client address
 * from. It is always written by this middleware, so a browser cannot spoof it.
 */
export const CLIENT_IP_HEADER = "x-centroid-client-ip";

/**
 * Sent only by the same-origin Vercel proxy. It proves that the IP beside it
 * was resolved by our own code instead of being supplied by the visitor.
 */
export const PROXY_SECRET_HEADER = "x-centroid-proxy-secret";

declare global {
  namespace Express {
    interface Request {
      /** Trusted client address resolved by `clientIpMiddleware`. */
      clientIp?: string;
    }
  }
}

/** Header values can arrive as an array when a client sends duplicates. */
function singleHeader(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" ? value : undefined;
}

/**
 * Accepts only a syntactically valid address. Ports (`1.2.3.4:443`), bracketed
 * IPv6 and zone identifiers are normalised away so they key the same bucket.
 */
function normalizeIp(value: string | undefined): string | null {
  if (!value) return null;

  let candidate = value.trim();
  if (!candidate) return null;

  // `[2001:db8::1]:443` -> `2001:db8::1`
  const bracketed = /^\[([^\]]+)\](?::\d+)?$/.exec(candidate);
  if (bracketed?.[1]) candidate = bracketed[1];

  // `203.0.113.7:443` -> `203.0.113.7`
  const ipv4WithPort = /^(\d{1,3}(?:\.\d{1,3}){3}):\d+$/.exec(candidate);
  if (ipv4WithPort?.[1]) candidate = ipv4WithPort[1];

  // A zone identifier (`fe80::1%eth0`) is not part of the address itself.
  const zone = candidate.indexOf("%");
  if (zone !== -1) candidate = candidate.slice(0, zone);

  if (candidate.length > 64) return null;
  return isIP(candidate) ? candidate : null;
}

/** Constant-time comparison so a wrong secret cannot be guessed by timing. */
function secretMatches(provided: string | undefined, expected: string): boolean {
  if (!provided || !expected) return false;

  const providedDigest = createHash("sha256").update(provided).digest();
  const expectedDigest = createHash("sha256").update(expected).digest();
  return timingSafeEqual(providedDigest, expectedDigest);
}

/**
 * Resolves exactly one trusted client address, in order of trust:
 *
 * 1. `x-centroid-client-ip` from the Vercel proxy, but only with the shared
 *    secret. This preserves per-device IPs when `/api/*` is proxied.
 * 2. `CF-Connecting-IP`. Render sits behind Cloudflare, which overwrites this
 *    header, so it cannot be forged by the browser. `X-Forwarded-For` cannot be
 *    used here: Render only appends to it, leaving client-supplied values in
 *    the chain.
 * 3. `X-Real-IP`, for a plain single proxy that sets it.
 * 4. The rightmost `X-Forwarded-For` entry, which is the hop added by the last
 *    proxy rather than a value supplied by the browser.
 * 5. The socket address, for direct connections (local development).
 */
export function resolveClientIp(req: Request): string {
  const headers = req.headers;

  if (
    proxySharedSecret &&
    secretMatches(singleHeader(headers[PROXY_SECRET_HEADER]), proxySharedSecret)
  ) {
    const proxied = normalizeIp(singleHeader(headers[CLIENT_IP_HEADER]));
    if (proxied) return proxied;
  }

  const cloudflare = normalizeIp(singleHeader(headers["cf-connecting-ip"]));
  if (cloudflare) return cloudflare;

  const realIp = normalizeIp(singleHeader(headers["x-real-ip"]));
  if (realIp) return realIp;

  const forwarded = headers["x-forwarded-for"];
  if (typeof forwarded === "string") {
    const hops = forwarded.split(",");
    for (let index = hops.length - 1; index >= 0; index -= 1) {
      const hop = normalizeIp(hops[index]);
      if (hop) return hop;
    }
  }

  return normalizeIp(req.socket.remoteAddress) ?? "unknown";
}

/**
 * Runs before Better Auth and the rate limiters. It overwrites the header they
 * read with one trusted address and strips the proxy secret so it is never
 * forwarded to another service or written to a log.
 */
export function clientIpMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const ip = resolveClientIp(req);

  req.clientIp = ip;
  req.headers[CLIENT_IP_HEADER] = ip;
  if (ip !== "unknown") req.headers["x-forwarded-for"] = ip;
  delete req.headers[PROXY_SECRET_HEADER];
  res.locals.clientIp = ip;

  next();
}
