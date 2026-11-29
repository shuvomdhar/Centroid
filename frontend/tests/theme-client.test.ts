import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../lib/api/client";
import { getAppearance, updateAppearance } from "../lib/api/theme";

function envelope(data: unknown, status = 200, errorCode = "") {
  return new Response(
    JSON.stringify({
      status: status < 400 ? "success" : "error",
      message: status < 400 ? "OK" : "Validation failed",
      timestamp: "2026-11-28T00:00:00.000Z",
      data: status < 400 ? data : null,
      errorCode,
    }),
    { status, headers: { "Content-Type": "application/json" } }
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Theme client", () => {
  it("reads the stored appearance preference with credentials", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(envelope({ theme: "system" }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getAppearance()).resolves.toEqual({ theme: "system" });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://localhost:5000/api/settings/appearance");
    expect(init).toMatchObject({ credentials: "include" });
  });

  it("patches the selected theme as a JSON body", async () => {
    const fetchMock = vi.fn().mockResolvedValue(envelope({ theme: "dark" }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(updateAppearance("dark")).resolves.toEqual({ theme: "dark" });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://localhost:5000/api/settings/appearance");
    expect(init).toMatchObject({
      method: "PATCH",
      credentials: "include",
      body: JSON.stringify({ theme: "dark" }),
    });
  });

  it("maps a rejected preference to ApiError", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(envelope(null, 400, "VALIDATION_ERROR"))
    );

    await expect(updateAppearance("light")).rejects.toMatchObject({
      name: "ApiError",
      status: 400,
      code: "VALIDATION_ERROR",
    } satisfies Partial<ApiError>);
  });
});
