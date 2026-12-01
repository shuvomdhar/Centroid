import { API_BASE_URL } from "./config";
import type { ApiEnvelope } from "./types";

export interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  /** JSON-serialisable request body. */
  body?: unknown;
  /**
   * Abort after this many milliseconds. The default leaves room for a Render
   * free-tier cold start (the first request can take ~30s to wake the API).
   */
  timeoutMs?: number;
}

/** Safe, UI-facing error. Never carries tokens, SQL or stack traces. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: unknown;

  constructor(
    message: string,
    status: number,
    code: string,
    details: unknown = null
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function parseEnvelope(
  response: Response
): Promise<ApiEnvelope<unknown> | null> {
  const text = await response.text();
  if (!text) return null;

  try {
    const parsed: unknown = JSON.parse(text);
    if (parsed && typeof parsed === "object") {
      return parsed as ApiEnvelope<unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Single entry point for backend calls. Sends cookies, supports caller
 * cancellation, parses the standard envelope and maps every failure to ApiError.
 * Responses may never contain session tokens: the browser uses HTTP-only
 * cookies and nothing is written to localStorage.
 */
export async function apiFetch<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const { body, timeoutMs = 45_000, headers, signal, ...rest } = options;
  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  const forwardAbort = () => controller.abort();
  signal?.addEventListener("abort", forwardAbort);

  try {
    const response = await fetch(url, {
      ...rest,
      method: rest.method ?? (body !== undefined ? "POST" : "GET"),
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: "include",
      signal: controller.signal,
    });

    const payload = await parseEnvelope(response);

    if (!response.ok || payload?.status !== "success") {
      const message =
        typeof payload?.message === "string" && payload.message
          ? payload.message
          : `Request failed with status ${response.status}`;
      const code =
        typeof payload?.errorCode === "string" && payload.errorCode
          ? payload.errorCode
          : "REQUEST_FAILED";

      throw new ApiError(message, response.status, code, payload?.data ?? null);
    }

    return payload.data as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;

    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiError("Request cancelled", 0, "ABORTED");
    }

    throw new ApiError(
      "Could not reach the Centroid API",
      0,
      "NETWORK_ERROR"
    );
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener("abort", forwardAbort);
  }
}
