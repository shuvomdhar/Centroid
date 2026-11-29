"use client";

import { useEffect, useRef } from "react";
import { getAppearance } from "@/lib/api/theme";
import { useTheme } from "./theme-provider";

/**
 * Applies the signed-in account's stored theme once per mount. Public visitors
 * keep the localStorage preference; an account preference wins after sign-in.
 */
export function ThemeSync() {
  const { setTheme } = useTheme();
  const synced = useRef(false);

  useEffect(() => {
    if (synced.current) return;
    synced.current = true;

    getAppearance()
      .then((appearance) => setTheme(appearance.theme))
      .catch(() => {
        // Offline or session expired: keep the local/system preference.
      });
  }, [setTheme]);

  return null;
}
