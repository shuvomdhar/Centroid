"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "./session-provider";

/** Client-side route guard. Backend authorization remains the real gate. */
export function AuthGuard({ children }: { children: ReactNode }) {
  const { status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/signin");
  }, [status, router]);

  if (status === "loading") {
    return (
      <div className="flex flex-col gap-4 p-6" aria-busy="true">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-24 w-full max-w-2xl" />
      </div>
    );
  }

  if (status === "unauthenticated") {
    return (
      <div className="p-6" aria-live="polite">
        <p className="type-body-md text-muted-foreground">
          Redirecting to sign in…
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
