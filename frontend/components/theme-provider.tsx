"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ComponentProps, ReactNode } from "react";
import type { ThemePreference } from "@/lib/api/theme";

export type { ThemePreference };

/**
 * next-themes owns the class attribute, localStorage and the pre-hydration
 * script. Signed-in preferences are reconciled with the backend by ThemeSync.
 */
export function ThemeProvider({
  children,
  ...props
}: Omit<ComponentProps<typeof NextThemesProvider>, "children"> & {
  children: ReactNode;
}) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      storageKey="centroid-theme"
      disableTransitionOnChange
      {...props}
    >
      {children}
    </NextThemesProvider>
  );
}

export { useTheme } from "next-themes";
