"use client";

import { useEffect, useState, type FormEvent } from "react";
import { UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSession } from "@/components/session-provider";
import { ApiError, apiFetch } from "@/lib/api/client";
import type { PublicUser } from "@/lib/api/types";

export function ProfileForm() {
  const { refresh } = useSession();
  const [profile, setProfile] = useState<PublicUser | null>(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch<PublicUser>("/api/profile")
      .then((data) => {
        if (!active) return;
        setProfile(data);
        setName(data.name);
      })
      .catch(() => {
        if (active) setError("Unable to load your profile.");
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setMessage(null);

    const trimmedName = name.trim();
    if (!trimmedName || trimmedName.length > 100) {
      setError("Name must be between 1 and 100 characters.");
      return;
    }

    setSaving(true);
    try {
      const updated = await apiFetch<PublicUser>("/api/profile", {
        method: "PATCH",
        body: { name: trimmedName },
      });
      setProfile(updated);
      await refresh();
      setMessage("Profile saved.");
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : "Unable to save your profile."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="max-w-2xl rounded-xl border-outline-variant bg-surface-container-lowest">
      <CardHeader>
        <CardTitle className="type-headline-md">Profile</CardTitle>
        <CardDescription className="type-body-md text-muted-foreground">
          Your name and optional profile photo. Image upload is coming soon.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {profile && (
          <p className="type-mono-sm mb-5 text-muted-foreground">
            ID {profile.id} · joined{" "}
            {new Date(profile.createdAt).toLocaleDateString()}
          </p>
        )}
        <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
          <div className="flex flex-col gap-2">
            <Label htmlFor="profile-name">Name</Label>
            <Input
              id="profile-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={100}
            />
          </div>
          <div className="flex flex-col gap-2">
            <span className="type-label-md">Profile photo (optional)</span>
            <div
              aria-disabled="true"
              aria-label="Image upload — coming soon"
              className="pointer-events-none flex cursor-not-allowed flex-col items-center gap-2 rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-6 py-8 text-center opacity-70 blur-[1.5px] select-none"
            >
              <UploadCloud className="size-7 text-muted-foreground" aria-hidden="true" />
              <span className="type-body-md">Click to upload or drag and drop</span>
              <span className="type-body-sm text-muted-foreground">
                PNG or JPG, up to 5 MB
              </span>
            </div>
            <p className="type-body-sm text-muted-foreground">
              Uploads are not available yet.
            </p>
          </div>

          {error && (
            <p className="type-body-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          {message && (
            <p className="type-body-sm text-success" role="status">
              {message}
            </p>
          )}

          <div>
            <Button type="submit" disabled={saving || !profile}>
              {saving ? "Saving…" : "Save profile"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
