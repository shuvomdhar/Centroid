import Link from "next/link";
import type { ReactNode } from "react";
import { BrandMark } from "@/components/brand-mark";
import { ThemeMenu } from "@/components/theme-menu";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col bg-surface">
      <header className="flex items-center justify-between px-6 py-6">
        <Link
          href="/"
          className="type-title-lg flex items-center gap-2 font-semibold text-black dark:text-white"
        >
          <BrandMark />
          <span>Centroid</span>
        </Link>
        <ThemeMenu />
      </header>
      <div className="flex flex-1 items-center justify-center px-6 pb-16">
        {children}
      </div>
    </main>
  );
}
