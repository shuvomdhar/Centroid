import { hashPassword } from "better-auth/crypto";
import prisma from "@core/config/prisma";
import AppErrorHandler from "@utils/handlers/appError.handlers";
import type {
  ChangePasswordInput,
  VerifyEmailInput,
} from "../validators/password.validator";

function mismatch(): AppErrorHandler {
  return new AppErrorHandler(
    "This email does not match the signed-in account.",
    400,
    "EMAIL_MISMATCH"
  );
}

export default class PasswordService {
  /** Step one: confirm which account the user intends to change. */
  static async verify(userId: number, input: VerifyEmailInput) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });

    if (!user || user.email.toLowerCase() !== input.email.toLowerCase()) {
      throw mismatch();
    }

    return { email: user.email, verified: true };
  }

  /** Step two: store a new Better Auth credential password. */
  static async change(userId: number, input: ChangePasswordInput) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });

    if (!user || user.email.toLowerCase() !== input.email.toLowerCase()) {
      throw mismatch();
    }

    const account = await prisma.account.findFirst({
      where: { userId, providerId: "credential" },
      select: { id: true },
    });

    if (!account) {
      throw new AppErrorHandler(
        "This account has no saved password.",
        400,
        "NO_PASSWORD"
      );
    }

    const password = await hashPassword(input.newPassword);
    await prisma.account.update({
      where: { id: account.id },
      data: { password },
    });

    return { updated: true };
  }
}
