"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BackendWarmup } from "@/components/backend-warmup";
import { BrandMark } from "@/components/brand-mark";
import { ThemeMenu } from "@/components/theme-menu";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type LandingPage = "home" | "features" | "about";

const LINKS: Array<{ href: string; label: string; page: LandingPage }> = [
  { href: "/#home", label: "Home", page: "home" },
  { href: "/#features", label: "Features", page: "features" },
  { href: "/#about", label: "About", page: "about" },
];

/** Public header shared by the landing and about pages. */
export function LandingHeader({ active }: { active: LandingPage }) {
  const [selected, setSelected] = useState(active);

  useEffect(() => {
    const sections = LINKS.map(({ page }) => ({
      page,
      section: document.getElementById(page),
    })).filter(
      (
        entry
      ): entry is { page: LandingPage; section: HTMLElement } =>
        entry.section !== null
    );

    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

        if (visible) {
          const section = sections.find(
            ({ section }) => section === visible.target
          );
          if (section) setSelected(section.page);
        }
      },
      { rootMargin: "-20% 0px -60% 0px", threshold: [0, 0.1, 0.5, 1] }
    );

    sections.forEach(({ section }) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  return (
    <header className="sticky top-0 z-30 -mx-6 flex flex-col items-center gap-3 bg-background/95 px-6 py-3 backdrop-blur sm:grid sm:grid-cols-[1fr_auto_1fr] sm:items-center">
      <BackendWarmup />
      <Link
        href="/"
        className="type-title-lg flex items-center gap-2 font-semibold text-black dark:text-white sm:justify-self-start"
      >
        <BrandMark />
        Centroid
      </Link>

      <nav
        aria-label="Primary"
        className="order-2 flex items-center gap-6 sm:order-none sm:justify-self-center"
      >
        {LINKS.map((link) => {
          const isSelected = selected === link.page;
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isSelected ? "location" : undefined}
              className={cn(
                "type-label-md relative px-1 py-2 transition-colors after:absolute after:right-1 after:bottom-0 after:left-1 after:h-0.5 after:rounded-full after:transition-transform",
                isSelected
                  ? "text-foreground after:scale-x-100 after:bg-primary"
                  : "text-muted-foreground after:scale-x-0 after:bg-transparent hover:text-foreground"
              )}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>

      <div className="order-3 flex items-center gap-2 sm:justify-self-end">
        <ThemeMenu />
        <nav aria-label="Account" className="flex items-center gap-2">
          <Button asChild variant="ghost">
            <Link href="/signin">Sign in</Link>
          </Button>
          <Button asChild>
            <Link href="/signup">Create account</Link>
          </Button>
        </nav>
      </div>
    </header>
  );
}
