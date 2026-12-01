import type { ReactNode } from "react";
import { ThemeMenu } from "@/components/theme-menu";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="relative flex min-h-screen items-center justify-center bg-surface px-6 py-12">
      <div className="absolute top-4 right-4">
        <ThemeMenu />
      </div>
      {children}
    </main>
  );
}
