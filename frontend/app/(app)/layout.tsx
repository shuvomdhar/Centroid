import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { AuthGuard } from "@/components/auth-guard";
import { SessionProvider } from "@/components/session-provider";
import { ThemeSync } from "@/components/theme-sync";

/**
 * Authenticated routes resolve the session in the browser before rendering, so
 * navigations into them intentionally block on that check.
 */
export const instant = false;

/** Shared shell for all authenticated Centroid pages. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <AuthGuard>
        <ThemeSync />
        <AppShell>{children}</AppShell>
      </AuthGuard>
    </SessionProvider>
  );
}
