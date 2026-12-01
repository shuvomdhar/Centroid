import { NextRequest, NextResponse } from "next/server";

/**
 * Same-origin API proxy: the browser calls `/api/*` on the Vercel domain and
 * this rewrites the request to Render. Session cookies stay first-party, so
 * third-party-cookie blocking cannot break sign-in.
 *
 * The backend cannot see the visitor's IP on its own, because Vercel (and
 * Cloudflare in front of Render) are always the immediate peer. We therefore
 * forward the IP Vercel resolved together with a shared secret. The backend
 * trusts that pair only when the secret matches, so a browser cannot choose
 * its own rate-limit bucket by sending headers.
 */

const CLIENT_IP_HEADER = "x-centroid-client-ip";
const PROXY_SECRET_HEADER = "x-centroid-proxy-secret";

const backendOrigin = (
  process.env.BACKEND_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  ""
)
  .trim()
  .replace(/\/+$/, "");

const proxySecret = (process.env.PROXY_SHARED_SECRET || "").trim();

/** Headers that describe a single connection and must not be forwarded. */
const HOP_BY_HOP = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
]);

/**
 * Vercel overwrites `x-forwarded-for` and `x-real-ip` with the visitor's
 * address, so the first value is the real client. Client-supplied `cf-*`
 * headers are ignored here; only Vercel-owned headers are used.
 */
function resolveClientIp(request: NextRequest): string | undefined {
  const forwarded = request.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  if (first) return first;

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  return undefined;
}

function forwardHeaders(request: NextRequest): Headers {
  const headers = new Headers();

  for (const [name, value] of request.headers) {
    const lower = name.toLowerCase();
    if (HOP_BY_HOP.has(lower)) continue;
    // Assigned below from values we control.
    if (lower === CLIENT_IP_HEADER || lower === PROXY_SECRET_HEADER) continue;
    // Client-supplied CDN headers must not reach the backend as if trusted.
    if (lower === "cf-connecting-ip" || lower === "true-client-ip") continue;
    // The rewrite targets a different host, so the original Host is invalid.
    if (lower === "host") continue;
    headers.set(name, value);
  }

  // better-call derives the request URL from this header. Vercel terminates
  // TLS, so the backend process itself only sees plain HTTP.
  headers.set("x-forwarded-proto", request.nextUrl.protocol.replace(":", ""));

  const clientIp = resolveClientIp(request);
  if (clientIp) headers.set(CLIENT_IP_HEADER, clientIp);

  if (proxySecret) headers.set(PROXY_SECRET_HEADER, proxySecret);

  return headers;
}

export default function proxy(request: NextRequest) {
  if (!backendOrigin) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "PROXY_NOT_CONFIGURED",
          message: "Set BACKEND_URL in the Vercel project settings.",
        },
      },
      { status: 502 }
    );
  }

  const target = new URL(
    `${backendOrigin}${request.nextUrl.pathname}${request.nextUrl.search}`
  );

  return NextResponse.rewrite(target, {
    request: { headers: forwardHeaders(request) },
  });
}

export const config = {
  matcher: ["/api/:path*"],
};
