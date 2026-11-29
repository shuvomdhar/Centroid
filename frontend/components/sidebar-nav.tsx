"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/workspace/notes", label: "Notes" },
  { href: "/workspace/safekey", label: "Safekey" },
  { href: "/workspace/expense-tracker", label: "Expense Tracker" },
] as const;

/**
 * Reads the current path at request time, so Next 16 requires it to sit behind
 * a Suspense boundary when pages are prerendered with Cache Components.
 */
export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Primary navigation">
      <ul className="flex flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                onClick={onNavigate}
                className={`block rounded-md px-3 py-2 text-sm transition-colors ${
                  active
                    ? "bg-muted font-medium text-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Static fallback used while the active-path state streams in. */
export function SidebarNavFallback() {
  return (
    <nav aria-label="Primary navigation">
      <ul className="flex flex-col gap-1">
        {NAV_ITEMS.map((item) => (
          <li key={item.href}>
            <span className="block rounded-md px-3 py-2 text-sm text-muted-foreground">
              {item.label}
            </span>
          </li>
        ))}
      </ul>
    </nav>
  );
}
