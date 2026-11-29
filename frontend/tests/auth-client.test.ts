import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AuthClientError,
  signInEmail,
  signOut,
  signUpEmail,
} from "../lib/api/auth-client";

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Better Auth client", () => {
  it("signs up with email/password and ignores the returned token", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      response({
        token: "must-not-be-stored",
        user: { id: "1", name: "Jane", email: "jane@example.com" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await signUpEmail("Jane", "jane@example.com", "Password123!");

    expect(result.user.name).toBe("Jane");
    expect(result).not.toHaveProperty("token");

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain("/api/auth/sign-up/email");
    expect(init).toMatchObject({
      method: "POST",
      credentials: "include",
      body: JSON.stringify({
        name: "Jane",
        email: "jane@example.com",
        password: "Password123!",
      }),
    });
  });

  it("maps Better Auth errors to a safe AuthClientError", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        response(
          {
            message: "Invalid email or password.",
            code: "INVALID_EMAIL_OR_PASSWORD",
          },
          401
        )
      )
    );

    await expect(
      signInEmail("jane@example.com", "wrong")
    ).rejects.toMatchObject({
      name: "AuthClientError",
      status: 401,
      code: "INVALID_EMAIL_OR_PASSWORD",
      message: "Invalid email or password.",
    } satisfies Partial<AuthClientError>);
  });

  it("handles network failures", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("Failed to fetch"))
    );

    await expect(signOut()).rejects.toMatchObject({
      code: "NETWORK_ERROR",
      status: 0,
    } satisfies Partial<AuthClientError>);
  });

  it("sends a credentialed sign-out request", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(response({ success: true }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(signOut()).resolves.toEqual({ success: true });
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      method: "POST",
      credentials: "include",
    });
  });
});
