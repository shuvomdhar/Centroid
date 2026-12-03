"use client";

import { useState, type FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AuthClientError,
  signInEmail,
  toPublicUser,
} from "@/lib/api/auth-client";
import { seedSessionUser } from "@/lib/session-seed";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const { user } = await signInEmail(email.trim(), password);
      // Hand the already-returned user to the app shell so the first
      // authenticated render does not wait for another round trip.
      seedSessionUser(toPublicUser(user));
      router.replace("/dashboard");
    } catch (caught) {
      setError(
        caught instanceof AuthClientError &&
          caught.code === "INVALID_EMAIL_OR_PASSWORD"
          ? "Incorrect email or password."
          : caught instanceof AuthClientError
            ? caught.message
            : "Unable to sign in. Try again."
      );
      setSubmitting(false);
    }
  };

  return (
    <AuthShell active="signin">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="aarav@centroid.dev"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="password">Password</Label>
            <span
              className="type-body-sm text-muted-foreground"
              title="Coming soon"
              aria-disabled="true"
            >
              Forgot password?
            </span>
          </div>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              className="pr-10"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="absolute top-1/2 right-1 -translate-y-1/2"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((current) => !current)}
            >
              {showPassword ? (
                <EyeOff aria-hidden="true" />
              ) : (
                <Eye aria-hidden="true" />
              )}
            </Button>
          </div>
        </div>

        {error && (
          <p className="type-body-sm text-destructive" role="alert">
            {error}
          </p>
        )}

        <Button type="submit" disabled={submitting} className="mt-2 w-full">
          {submitting ? "Signing in…" : "Sign in to Centroid"}
        </Button>
      </form>
    </AuthShell>
  );
}
