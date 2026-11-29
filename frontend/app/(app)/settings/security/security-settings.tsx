"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChangePasswordForm } from "@/components/settings/change-password-form";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ApiError } from "@/lib/api/client";
import { deleteCurrentAccount } from "@/lib/api/auth";

export function SecuritySettings() {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const deleteAccount = async () => {
    setDeleting(true);
    setError(null);
    try {
      await deleteCurrentAccount();
      router.replace("/signin");
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "Unable to delete your account. Try again."
      );
      setDeleting(false);
      setConfirming(false);
    }
  };

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <Card className="rounded-xl border-outline-variant bg-surface-container-lowest">
        <CardHeader>
          <CardTitle className="type-headline-md">Change password</CardTitle>
          <CardDescription className="type-body-md text-muted-foreground">
            Confirm the account email, then set and confirm a new password.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChangePasswordForm />
        </CardContent>
      </Card>

      <Card className="rounded-xl border-outline-variant bg-surface-container-low">
        <CardHeader>
          <CardTitle className="type-headline-md">Delete account</CardTitle>
          <CardDescription className="type-body-md text-muted-foreground">
            Delete your account and sign out of all active sessions. You will
            no longer be able to sign in.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-start gap-3">
          {error && (
            <p className="type-body-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <Button
            type="button"
            variant="destructive"
            disabled={deleting}
            onClick={() => setConfirming(true)}
          >
            Delete account
          </Button>
        </CardContent>
      </Card>

      {confirming && (
        <AlertDialog
          open
          onOpenChange={(next) => {
            if (!next && !deleting) setConfirming(false);
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your account?</AlertDialogTitle>
              <AlertDialogDescription>
                Your account will be archived and all active sessions revoked.
                You will be signed out and will not be able to sign in again.
                This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={deleting}
                onClick={(event) => {
                  event.preventDefault();
                  void deleteAccount();
                }}
              >
                {deleting ? "Deleting…" : "Delete account"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}
