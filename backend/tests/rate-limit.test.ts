import { beforeEach, describe, expect, it } from "vitest";
import {
  clearRateLimits,
  createRateLimiter,
} from "../src/shared/middleware/rateLimit.middleware";

function fakeResponse() {
  const headers: Record<string, string> = {};
  let statusCode = 200;
  let body: any = null;

  const res: any = {
    req: {
      method: "POST",
      originalUrl: "/api/auth/sign-in/email",
      timing: undefined,
    },
    setHeader: (name: string, value: string) => {
      headers[name] = value;
    },
    status(code: number) {
      statusCode = code;
      return this;
    },
    type() {
      return this;
    },
    send(payload: string) {
      body = JSON.parse(payload);
      return this;
    },
  };

  Object.defineProperty(res, "statusCode", { get: () => statusCode });
  Object.defineProperty(res, "body", { get: () => body });
  Object.defineProperty(res, "headers", { get: () => headers });

  return res;
}

const requestFrom = (ip: string) =>
  ({ socket: { remoteAddress: ip } }) as any;

beforeEach(() => {
  clearRateLimits();
});

describe("auth rate limiting", () => {
  it("allows up to max requests, then returns 429 with Retry-After", () => {
    const limiter = createRateLimiter({
      prefix: "unit-limit",
      windowMs: 60_000,
      max: 2,
      skip: () => false,
    });
    const req = requestFrom("10.0.0.1");
    const results: Array<{ status: number; body: any; headers: any; next: boolean }> = [];

    for (let i = 0; i < 3; i++) {
      const res = fakeResponse();
      let nextCalled = false;
      limiter(req, res, () => {
        nextCalled = true;
      });
      results.push({
        status: res.statusCode,
        body: res.body,
        headers: res.headers,
        next: nextCalled,
      });
    }

    expect(results[0].next).toBe(true);
    expect(results[1].next).toBe(true);
    expect(results[2].next).toBe(false);
    expect(results[0].status).toBe(200);
    expect(results[2].status).toBe(429);
    expect(results[2].body.errorCode).toBe("RATE_LIMITED");
    expect(Number(results[2].headers["Retry-After"])).toBeGreaterThan(0);
  });

  it("keeps separate buckets per client IP", () => {
    const limiter = createRateLimiter({
      prefix: "unit-ip",
      windowMs: 60_000,
      max: 1,
      skip: () => false,
    });

    const first = fakeResponse();
    limiter(requestFrom("10.0.0.2"), first, () => {});

    const second = fakeResponse();
    let secondNext = false;
    limiter(requestFrom("10.0.0.3"), second, () => {
      secondNext = true;
    });

    expect(first.statusCode).toBe(200);
    expect(second.statusCode).toBe(200);
    expect(secondNext).toBe(true);
  });

  it("honours the skip predicate", () => {
    const limiter = createRateLimiter({
      prefix: "unit-skip",
      windowMs: 60_000,
      max: 0,
      skip: () => true,
    });

    const res = fakeResponse();
    let nextCalled = false;
    limiter(requestFrom("10.0.0.4"), res, () => {
      nextCalled = true;
    });

    expect(nextCalled).toBe(true);
    expect(res.statusCode).toBe(200);
  });
});
