"use client";

import { useState, type FormEvent } from "react";
import { Check, Eye, EyeOff, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/lib/api/client";
import {
  changeAccountPassword,
  verifyPasswordEmail,
} from "@/lib/api/password";

type Step = "email" | "password" | "done";

function message(caught: unknown, fallback: string) {
  return caught instanceof ApiError ? caught.message : fallback;
}

function strength(value: string): { score: number; label: string } {
  let score = 0;
  if (value.length >= 8) score += 1;
  if (value.length >= 12) score += 1;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score += 1;
  if (/\d/.test(value) && /[^A-Za-z0-9]/.test(value)) score += 1;
  const labels = ["Weak", "Fair", "Good", "Strong", "Very strong"];
  return { score, label: labels[score] };
}

export function ChangePasswordForm() {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkEmail = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!email.trim()) {
      setError("Enter the email of the account whose password you want to change.");
      return;
    }

    setBusy(true);
    try {
      await verifyPasswordEmail(email.trim());
      setStep("password");
    } catch (caught) {
      setError(message(caught, "Unable to verify that email. Try again."));
    } finally {
      setBusy(false);
    }
  };

  const savePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match. Rewrite the confirmation to match.");
      return;
    }
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setBusy(true);
    try {
      await changeAccountPassword({
        email: email.trim(),
        newPassword,
        confirmPassword,
      });
      setNewPassword("");
      setConfirmPassword("");
      setStep("done");
    } catch (caught) {
      setError(message(caught, "Unable to save the password. Try again."));
    } finally {
      setBusy(false);
    }
  };

  const level = strength(newPassword);

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <p className="type-body-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      {step === "email" && (
        <form onSubmit={checkEmail} className="flex flex-col gap-3" noValidate>
          <p className="type-body-sm text-muted-foreground">
            First, enter the email address of the account you want to update.
          </p>
          <div className="flex flex-col gap-1">
            <Label htmlFor="password-check-email">Account email</Label>
            <Input
              id="password-check-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
            />
          </div>
          <div>
            <Button type="submit" disabled={busy}>
              {busy ? "Checking…" : "Check email"}
            </Button>
          </div>
        </form>
      )}

      {step === "password" && (
        <form onSubmit={savePassword} className="flex flex-col gap-3" noValidate>
          <p className="type-body-sm text-muted-foreground">
            Setting a new password for <strong>{email.trim()}</strong>.
          </p>
          <div className="flex flex-col gap-1">
            <Label htmlFor="new-password">New password</Label>
            <div className="relative">
              <Input
                id="new-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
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
            {newPassword && (
              <div className="flex items-center gap-2">
                <div className="flex h-1.5 flex-1 gap-1">
                  {[0, 1, 2, 3].map((index) => (
                    <span
                      key={index}
                      className={`h-full flex-1 rounded-full ${
                        index < level.score ? "bg-primary" : "bg-muted"
                      }`}
                    />
                  ))}
                </div>
                <span className="type-body-sm text-muted-foreground">
                  {level.label}
                </span>
              </div>
            )}
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="confirm-password">Confirm new password</Label>
            <Input
              id="confirm-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={busy}>
              <LockKeyhole aria-hidden="true" />
              {busy ? "Saving…" : "Save password"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={busy}
              onClick={() => {
                setStep("email");
                setNewPassword("");
                setConfirmPassword("");
                setError(null);
              }}
            >
              Use a different email
            </Button>
          </div>
        </form>
      )}

      {step === "done" && (
        <div className="flex flex-col gap-3">
          <p className="type-body-md flex items-center gap-2 text-success" role="status">
            <Check className="size-4" aria-hidden="true" />
            Password saved. Use it the next time you sign in.
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setStep("email");
              setEmail("");
              setError(null);
            }}
          >
            Change another password
          </Button>
        </div>
      )}
    </div>
  );
}
