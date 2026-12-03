"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOut } from "@/lib/api/auth-client";
import { clearSeededSessionUser } from "@/lib/session-seed";
import { useSession } from "./session-provider";

export function AccountMenu() {
  const { user } = useSession();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  if (!user) return null;

  const handleSignOut = async () => {
    try {
      await signOut();
      clearSeededSessionUser();
      router.replace("/signin");
    } catch {
      setError("Unable to sign out. Try again.");
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Account menu"
          className="flex items-center gap-2 rounded-lg px-2 py-1 text-sm transition-colors hover:bg-muted"
        >
          <Badge variant="secondary" aria-hidden="true">
            {user.name.slice(0, 1).toUpperCase()}
          </Badge>
          <span className="hidden sm:inline">{user.name}</span>
          <ChevronDown className="size-3" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="flex flex-col gap-0.5">
          <span className="type-title-md">{user.name}</span>
          <span className="type-body-sm font-normal text-muted-foreground">
            {user.email}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/settings/profile">Profile</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/settings/appearance">Appearance</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/settings/security">Security</Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={handleSignOut}>Sign out</DropdownMenuItem>
        {error && (
          <p className="type-body-sm px-2 py-1 text-destructive" role="alert">
            {error}
          </p>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
