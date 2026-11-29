"use client";

import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useTheme } from "@/components/theme-provider";
import {
  asThemePreference,
  updateAppearance,
  type ThemePreference,
} from "@/lib/api/theme";

const OPTIONS: Array<{ value: ThemePreference; label: string }> = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

export function AppearanceForm() {
  const { theme, setTheme } = useTheme();
  const current = asThemePreference(theme);
  const [saving, setSaving] = useState<ThemePreference | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<ThemePreference | null>(null);

  const select = async (next: ThemePreference) => {
    if (saving || next === current) return;

    const previous = current ?? "system";
    setError(null);
    setSaved(null);
    setSaving(next);
    setTheme(next);

    try {
      await updateAppearance(next);
      setSaved(next);
    } catch {
      setTheme(previous);
      setError("Unable to save this preference. Your previous theme was restored.");
    } finally {
      setSaving(null);
    }
  };

  return (
    <Card className="max-w-2xl rounded-xl border-outline-variant bg-surface-container-lowest">
      <CardHeader>
        <CardTitle className="type-headline-md">Appearance</CardTitle>
        <CardDescription className="type-body-md text-muted-foreground">
          Choose how Centroid looks. System follows your device setting.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-3" role="group" aria-label="Theme">
          {OPTIONS.map((option) => {
            const selected = current === option.value;

            return (
              <Button
                key={option.value}
                type="button"
                variant={selected ? "default" : "outline"}
                aria-pressed={selected}
                disabled={saving !== null}
                onClick={() => void select(option.value)}
              >
                {saving === option.value ? (
                  <Loader2 className="animate-spin" aria-hidden="true" />
                ) : selected ? (
                  <Check aria-hidden="true" />
                ) : null}
                {option.label}
              </Button>
            );
          })}
        </div>

        {error && (
          <p className="type-body-sm mt-4 text-destructive" role="alert">
            {error}
          </p>
        )}
        {saved && (
          <p className="type-body-sm mt-4 text-success" role="status">
            Saved. This preference is stored on your account.
          </p>
        )}

        <p className="type-body-sm mt-6 text-muted-foreground">
          Appearance is stored per account on the backend. Signed-out visitors
          keep the preference in this browser.
        </p>
      </CardContent>
    </Card>
  );
}
