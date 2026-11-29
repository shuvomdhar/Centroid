import { afterEach, describe, expect, it, vi } from "vitest";
import { apiFetch, ApiError } from "../lib/api/client";
import {
  getApplication,
  listApplications,
} from "../lib/api/applications";
import { deleteCurrentAccount } from "../lib/api/auth";

function envelope<T>(data: T) {
  return {
    status: "success",
    message: "OK",
    timestamp: "2026-11-28T00:00:00.000Z",
    data,
    errorCode: "",
    meta: {},
  };
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("apiFetch", () => {
  it("returns envelope data with credentialed requests", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse(envelope({ ok: true })));
    vi.stubGlobal("fetch", fetchMock);

    await expect(apiFetch<{ ok: boolean }>("/api/health")).resolves.toEqual({
      ok: true,
    });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain("/api/health");
    expect(init).toMatchObject({
      credentials: "include",
      method: "GET",
    });
    expect(init.headers).not.toHaveProperty("Authorization");
  });

  it("maps backend errors to ApiError with the stable code", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse(
          {
            status: "fail",
            message: "Authentication required",
            timestamp: "2026-11-28T00:00:00.000Z",
            data: null,
            errorCode: "UNAUTHENTICATED",
          },
          401
        )
      )
    );

    await expect(apiFetch("/api/me")).rejects.toMatchObject({
      name: "ApiError",
      status: 401,
      code: "UNAUTHENTICATED",
      message: "Authentication required",
    } satisfies Partial<ApiError>);
  });

  it("handles non-JSON errors without leaking the body", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("Bad Gateway", { status: 502 }))
    );

    await expect(apiFetch("/api/me")).rejects.toMatchObject({
      code: "REQUEST_FAILED",
      status: 502,
      message: "Request failed with status 502",
    } satisfies Partial<ApiError>);
  });

  it("maps network failures to NETWORK_ERROR", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("Failed to fetch"))
    );

    await expect(apiFetch("/api/me")).rejects.toMatchObject({
      code: "NETWORK_ERROR",
      status: 0,
    } satisfies Partial<ApiError>);
  });

  it("supports caller cancellation", async () => {
    const controller = new AbortController();

    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) => {
            init.signal?.addEventListener("abort", () => {
              reject(new DOMException("Aborted", "AbortError"));
            });
          })
      )
    );

    const pending = apiFetch("/api/me", { signal: controller.signal });
    controller.abort();

    await expect(pending).rejects.toMatchObject({
      code: "ABORTED",
      status: 0,
    } satisfies Partial<ApiError>);
  });

  it("serializes JSON bodies exactly once", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse(envelope({ id: 1 })));
    vi.stubGlobal("fetch", fetchMock);

    await apiFetch("/api/notes", {
      method: "POST",
      body: { title: "Test", content: "Body" },
    });

    const [, init] = fetchMock.mock.calls[0];
    expect(init.body).toBe('{"title":"Test","content":"Body"}');
    expect(init.headers).toMatchObject({
      "Content-Type": "application/json",
    });
  });
});

describe("registry client", () => {
  it("builds pagination query strings", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse(envelope({ items: [], pagination: {} })));
    vi.stubGlobal("fetch", fetchMock);

    await listApplications({ page: 2, pageSize: 5 });

    expect(fetchMock.mock.calls[0][0]).toContain("?page=2&pageSize=5");
  });

  describe("account client", () => {
    it("deletes the current account with an authenticated DELETE request", async () => {
      const fetchMock = vi.fn().mockResolvedValue(jsonResponse(envelope(null)));
      vi.stubGlobal("fetch", fetchMock);

      await expect(deleteCurrentAccount()).resolves.toBeNull();

      expect(fetchMock.mock.calls[0][0]).toContain("/api/me");
      expect(fetchMock.mock.calls[0][1]).toMatchObject({
        method: "DELETE",
        credentials: "include",
      });
    });
  });

  it("encodes application keys in detail paths", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse(envelope({ key: "notes" })));
    vi.stubGlobal("fetch", fetchMock);

    await getApplication("bad key");

    expect(fetchMock.mock.calls[0][0]).toContain("/api/applications/bad%20key");
  });
});
