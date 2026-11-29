import { apiFetch } from "./client";
import type { PublicUser } from "./types";

/** Reads the current session user. Returns null-shaped 401 via ApiError. */
export function getCurrentUser() {
  return apiFetch<PublicUser>("/api/me");
}

/** Archives the current account and revokes its active sessions. */
export function deleteCurrentAccount() {
  return apiFetch<null>("/api/me", { method: "DELETE" });
}
