import prisma from "@core/config/prisma";

export type AccountStatusValue = "active" | "inactive" | "archive" | "failure";

/**
 * Account lifecycle is stored on the User row. Better Auth hooks and the
 * application error handler call these helpers so every transition is written
 * in one place.
 */
export default class AccountStatusService {
  static async setStatus(userId: number, status: AccountStatusValue): Promise<void> {
    await prisma.user.updateMany({ where: { id: userId }, data: { status } });
  }

  /** Sign-up and sign-in both create a session. Archived accounts stay archived. */
  static async markActive(userId: number): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { status: true },
    });
    if (user?.status !== "archive") await this.setStatus(userId, "active");
  }

  /** Archived accounts cannot open a new session. */
  static async isArchived(userId: number): Promise<boolean> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { status: true },
    });
    return user?.status === "archive";
  }

  /** Sign-out marks the account inactive once no session remains. */
  static async markInactive(userId: number): Promise<void> {
    const sessions = await prisma.session.count({ where: { userId } });
    if (sessions === 0) await this.setStatus(userId, "inactive");
  }

  /** Unexpected application failures mark the account as failed. */
  static async markFailure(userId: number): Promise<void> {
    await this.setStatus(userId, "failure");
  }

  /** Soft delete: the row stays but the account can no longer sign in. */
  static async archive(userId: number): Promise<void> {
    await prisma.$transaction([
      prisma.user.updateMany({ where: { id: userId }, data: { status: "archive" } }),
      prisma.session.deleteMany({ where: { userId } }),
    ]);
  }
}
