import { apiFetch } from "./client";
import type { AppearanceDTO } from "./types";

export type ThemePreference = AppearanceDTO["theme"];

/** Narrows next-themes' `string | undefined` value to a supported preference. */
export function asThemePreference(
  value: string | undefined
): ThemePreference | undefined {
  return value === "light" || value === "dark" || value === "system"
    ? value
    : undefined;
}

/** Signed-in appearance preference. Returns the backend's stored value. */
export function getAppearance() {
  return apiFetch<AppearanceDTO>("/api/settings/appearance");
}

/** Persists the signed-in user's theme preference. */
export function updateAppearance(theme: ThemePreference) {
  return apiFetch<AppearanceDTO>("/api/settings/appearance", {
    method: "PATCH",
    body: { theme },
  });
}
