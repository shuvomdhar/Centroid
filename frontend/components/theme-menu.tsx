"use client";

import { useState } from "react";
import { Check, Loader2, Monitor, Moon, Sun, SunMoon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  asThemePreference,
  type ThemePreference,
} from "@/lib/api/theme";
import { useHydrated } from "@/lib/use-hydrated";
import { useTheme } from "./theme-provider";

const OPTIONS = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const satisfies ReadonlyArray<{
  value: ThemePreference;
  label: string;
  icon: typeof Sun;
}>;

const LABELS: Record<ThemePreference, string> = {
  light: "Light",
  dark: "Dark",
  system: "System",
};

/**
 * Header theme switch. Public pages persist through next-themes/localStorage;
 * signed-in pages also pass a `persist` callback for the backend preference.
 */
export function ThemeMenu({
  persist,
}: {
  persist?: (theme: ThemePreference) => Promise<unknown>;
}) {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const hydrated = useHydrated();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState<ThemePreference | null>(null);
  const [error, setError] = useState<string | null>(null);

  const current = asThemePreference(theme);
  const TriggerIcon = !hydrated
    ? SunMoon
    : resolvedTheme === "dark"
      ? Moon
      : Sun;

  const select = async (next: ThemePreference) => {
    if (saving) return;

    setError(null);

    if (next === current) {
      setOpen(false);
      return;
    }

    const previous = current ?? "system";
    setTheme(next);

    if (!persist) {
      setOpen(false);
      return;
    }

    setSaving(next);
    try {
      await persist(next);
      setOpen(false);
    } catch {
      setTheme(previous);
      setError("Could not save your theme. The previous one was restored.");
    } finally {
      setSaving(null);
    }
  };

  return (
    <DropdownMenu
      open={open}
      onOpenChange={(next) => {
        if (saving) return;
        setOpen(next);
        if (next) setError(null);
      }}
    >
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={
            current ? `Theme: ${LABELS[current]}` : "Choose colour theme"
          }
          title="Change theme"
        >
          {saving ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <TriggerIcon aria-hidden="true" />
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuLabel>Theme</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {OPTIONS.map((option) => {
          const Icon = option.icon;
          const selected = current === option.value;

          return (
            <DropdownMenuItem
              key={option.value}
              disabled={saving !== null}
              onSelect={(event) => {
                event.preventDefault();
                void select(option.value);
              }}
            >
              <Icon className="text-muted-foreground" aria-hidden="true" />
              <span className="flex-1">{option.label}</span>
              {saving === option.value ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : selected ? (
                <Check aria-hidden="true" />
              ) : null}
              {selected && <span className="sr-only"> (selected)</span>}
            </DropdownMenuItem>
          );
        })}
        {error && (
          <>
            <DropdownMenuSeparator />
            <p
              role="alert"
              className="type-body-sm px-2 py-1.5 text-destructive"
            >
              {error}
            </p>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
