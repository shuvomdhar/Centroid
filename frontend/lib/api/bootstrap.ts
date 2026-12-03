import { apiFetch } from "./client";
import type { BootstrapDTO } from "./types";

/**
 * Reads the session user and appearance preference in one request. The
 * authenticated layout needs both before it can render, so combining them
 * removes a full network round trip from every page load.
 */
export function getBootstrap() {
  return apiFetch<BootstrapDTO>("/api/me/bootstrap");
}
