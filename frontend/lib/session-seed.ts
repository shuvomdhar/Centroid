import type { PublicUser } from "./api/types";

/**
 * In-memory, one-shot user returned by the sign-in/sign-up response.
 *
 * The auth response already proves the session was created, so the first
 * authenticated render can use this user immediately instead of waiting for a
 * `/api/me/bootstrap` round trip. The provider still revalidates in the
 * background. This is intentionally module memory only (never localStorage or
 * a non-HTTP-only cookie); the cookie remains the source of truth.
 */
let seededUser: { user: PublicUser; at: number } | null = null;

const MAX_SEED_AGE_MS = 60_000;

export function seedSessionUser(user: PublicUser): void {
  seededUser = { user, at: Date.now() };
}

/** Reads the seed without consuming it (React may run an initializer twice). */
export function peekSeededSessionUser(): PublicUser | null {
  if (!seededUser) return null;

  if (Date.now() - seededUser.at > MAX_SEED_AGE_MS) {
    seededUser = null;
    return null;
  }

  return seededUser.user;
}

export function clearSeededSessionUser(): void {
  seededUser = null;
}
