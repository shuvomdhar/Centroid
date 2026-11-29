"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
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
import {
  AuthClientError,
  signInEmail,
} from "@/lib/api/auth-client";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
      await signInEmail(email.trim(), password);
      router.replace("/dashboard");
      router.refresh();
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
    <Card className="w-full max-w-md rounded-xl border-outline-variant bg-surface-container-lowest">
      <CardHeader>
        <CardTitle className="type-headline-lg">Sign in</CardTitle>
        <CardDescription className="type-body-md text-muted-foreground">
          Use your Centroid email and password.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>

          {error && (
            <p className="type-body-sm text-destructive" role="alert">
              {error}
            </p>
          )}

          <Button type="submit" disabled={submitting}>
            {submitting ? "Signing in…" : "Sign in"}
          </Button>
        </form>

        <div className="mt-6 border-t border-border pt-5">
          <Button type="button" variant="outline" disabled className="w-full">
            Sign in with Google — coming soon
          </Button>
          <p className="type-body-sm mt-4 text-muted-foreground">
            New here?{" "}
            <Link href="/signup" className="text-primary underline-offset-4 hover:underline">
              Create account
            </Link>
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
