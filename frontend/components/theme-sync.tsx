"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "./theme-provider";
import { useSession } from "./session-provider";

/**
 * Applies the signed-in account's stored theme once the shared session
 * bootstrap resolves. The preference arrives with the user, so this no longer
 * makes its own request. Public visitors keep the localStorage preference.
 */
export function ThemeSync() {
  const { appearance } = useSession();
  const { setTheme } = useTheme();
  const applied = useRef<string | null>(null);

  useEffect(() => {
    if (!appearance) return;
    if (applied.current === appearance.theme) return;

    applied.current = appearance.theme;
    setTheme(appearance.theme);
  }, [appearance, setTheme]);

  return null;
}
