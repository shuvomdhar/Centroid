import { API_BASE_URL } from "./config";
import type { PublicUser } from "./types";

/** Better Auth's own JSON is not the standard envelope, so it needs a client. */
export interface AuthUser {
  id: string | number;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

/** Maps Better Auth's user shape to the safe DTO the app renders. */
export function toPublicUser(user: AuthUser): PublicUser {
  const now = new Date().toISOString();

  return {
    id: Number(user.id),
    name: user.name,
    email: user.email,
    emailVerified: user.emailVerified,
    image: user.image ?? null,
    status: "active",
    createdAt: user.createdAt
      ? new Date(user.createdAt).toISOString()
      : now,
    updatedAt: user.updatedAt
      ? new Date(user.updatedAt).toISOString()
      : now,
  };
}

export class AuthClientError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = "AuthClientError";
    this.status = status;
    this.code = code;
  }
}

async function authRequest<T>(path: string, body: unknown): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(body),
    });
  } catch {
    throw new AuthClientError("Could not reach the Centroid API", 0, "NETWORK_ERROR");
  }

  const payload: unknown = await response.json().catch(() => null);
  const error = payload as { message?: string; code?: string } | null;

  if (!response.ok || !payload) {
    throw new AuthClientError(
      error?.message || "Unable to complete the request",
      response.status,
      error?.code || "AUTH_ERROR"
    );
  }

  return payload as T;
}

/** Token from the response is deliberately dropped; the cookie is the session. */
export async function signUpEmail(
  name: string,
  email: string,
  password: string
) {
  const result = await authRequest<{ user: AuthUser; token?: string }>(
    "/api/auth/sign-up/email",
    { name, email, password }
  );
  return { user: result.user };
}

export async function signInEmail(email: string, password: string) {
  const result = await authRequest<{ user: AuthUser; token?: string }>(
    "/api/auth/sign-in/email",
    { email, password }
  );
  return { user: result.user };
}

export function signOut() {
  return authRequest<{ success: boolean }>("/api/auth/sign-out", {});
}
