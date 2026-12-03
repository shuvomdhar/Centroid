import type { ReactNode } from "react";
import Link from "next/link";
import { BackendWarmup } from "@/components/backend-warmup";
import { BrandMark } from "@/components/brand-mark";
import { cn } from "@/lib/utils";

/** Shared centred shell for the sign-in and sign-up screens. */
export function AuthShell({
  active,
  children,
}: {
  active: "signin" | "signup";
  children: ReactNode;
}) {
  const tabs = [
    { href: "/signin", label: "Sign in", key: "signin" },
    { href: "/signup", label: "Create account", key: "signup" },
  ] as const;

  return (
    <div className="w-full max-w-[420px]">
      <BackendWarmup />
      <div className="mb-7 flex flex-col items-center gap-2 text-center">
        <Link
          href="/"
          className="flex items-center gap-2 font-semibold text-black dark:text-white"
        >
          <BrandMark />
          <span className="type-title-lg">centroid</span>
        </Link>
        <p className="type-body-sm text-muted-foreground">
          One authenticated hub for all your personal project pages.
        </p>
      </div>

      <div className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-6 shadow-[0_18px_60px_rgba(0,0,0,0.07)]">
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-surface-container p-1">
          {tabs.map((tab) => {
            const selected = active === tab.key;
            return (
              <Link
                key={tab.key}
                href={tab.href}
                aria-current={selected ? "page" : undefined}
                className={cn(
                  "type-label-md rounded-lg px-3 py-2 text-center transition",
                  selected
                    ? "bg-surface-container-lowest text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>

        {/* <div className="my-6 flex items-center gap-3">
          <span className="h-px flex-1 bg-border" aria-hidden="true" />
          <span className="type-body-sm text-muted-foreground">or with email</span>
          <span className="h-px flex-1 bg-border" aria-hidden="true" />
        </div> */}

        {children}
      </div>
    </div>
  );
}
