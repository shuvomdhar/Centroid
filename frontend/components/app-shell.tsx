"use client";

import Link from "next/link";
import { Suspense, useState, type ReactNode } from "react";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { updateAppearance } from "@/lib/api/theme";
import { BrandMark } from "./brand-mark";
import { AccountMenu } from "./account-menu";
import { PageTransition } from "./page-transition";
import { SidebarNav, SidebarNavFallback } from "./sidebar-nav";
import { ThemeMenu } from "./theme-menu";
import { useSession } from "./session-provider";

/**
 * Shared authenticated shell: header, internal sidebar navigation, main region
 * and the account menu.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { status } = useSession();

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
      >
        Skip to content
      </a>

      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-border px-4 lg:px-6">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          aria-label={sidebarOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={sidebarOpen}
          aria-controls="app-sidebar"
          onClick={() => setSidebarOpen((open) => !open)}
        >
          <Menu aria-hidden="true" />
        </Button>

        <Link
          href="/dashboard"
          className="flex items-center gap-2 font-semibold tracking-tight text-black dark:text-white"
        >
          <BrandMark />
          <span>Centroid</span>
        </Link>

        <div className="ml-auto flex items-center gap-2" aria-live="polite">
          <ThemeMenu persist={updateAppearance} />
          {status === "authenticated" ? (
            <AccountMenu />
          ) : status === "loading" ? (
            <span className="type-body-sm text-muted-foreground">Loading…</span>
          ) : (
            <span className="type-body-sm text-muted-foreground">
              Not signed in
            </span>
          )}
        </div>
      </header>

      <div className="flex flex-1">
        {sidebarOpen && (
          <button
            type="button"
            aria-label="Close navigation"
            className="fixed inset-0 z-20 bg-black/40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <aside
          id="app-sidebar"
          aria-label="Feature navigation"
          className={`fixed top-14 bottom-0 left-0 z-30 w-64 border-r border-border bg-background p-4 transition-transform lg:static lg:top-auto lg:z-auto lg:translate-x-0 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <Suspense fallback={<SidebarNavFallback />}>
            <SidebarNav onNavigate={() => setSidebarOpen(false)} />
          </Suspense>
          {/* <p className="type-body-sm mt-6 text-muted-foreground">
            Notes is live. Other feature areas are coming soon.
          </p> */}
        </aside>

        <main
          id="main-content"
          className="min-w-0 flex-1 p-6 lg:p-8"
          tabIndex={-1}
        >
          <Suspense fallback={children}>
            <PageTransition>{children}</PageTransition>
          </Suspense>
        </main>
      </div>
    </div>
  );
}
