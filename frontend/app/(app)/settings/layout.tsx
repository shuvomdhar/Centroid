import Link from "next/link";
import type { ReactNode } from "react";

/** Settings screens wait on the client session check in the (app) layout. */
export const instant = false;

const SETTINGS_LINKS = [
  { href: "/settings/profile", label: "Profile" },
  { href: "/settings/security", label: "Security" },
  { href: "/settings/appearance", label: "Appearance" },
] as const;

export default function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <section className="flex flex-col gap-8">
      <header>
        <h1 className="type-headline-lg">Settings</h1>
        <p className="type-body-md mt-1 text-muted-foreground">
          Manage your Centroid account and preferences.
        </p>
      </header>
      <div className="grid gap-8 lg:grid-cols-12">
        <nav aria-label="Settings" className="lg:col-span-3">
          <ul className="flex gap-1 lg:flex-col">
            {SETTINGS_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="type-title-md block rounded-lg px-3 py-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0 lg:col-span-9">{children}</div>
      </div>
    </section>
  );
}
