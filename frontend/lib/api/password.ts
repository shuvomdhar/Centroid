import { apiFetch } from "./client";

export interface VerifyEmailResponse {
  email: string;
  verified: boolean;
}

export interface ChangePasswordResponse {
  updated: boolean;
}

/** Step one of the signed-in password change flow. */
export function verifyPasswordEmail(email: string) {
  return apiFetch<VerifyEmailResponse>("/api/password/verify-email", {
    method: "POST",
    body: { email },
  });
}

/** Step two: set and confirm the new password. */
export function changeAccountPassword(input: {
  email: string;
  newPassword: string;
  confirmPassword: string;
}) {
  return apiFetch<ChangePasswordResponse>("/api/password/change", {
    method: "POST",
    body: input,
  });
}
