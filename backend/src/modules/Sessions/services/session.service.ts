import { auth } from "@core/config/auth";
import { getPaginationWindow, paginate } from "@shared/pagination/pagination";
import type { PaginatedData } from "@shared/types/api.types";
import AppErrorHandler from "@utils/handlers/appError.handlers";

export interface SessionDTO {
  id: number;
  createdAt: Date;
  updatedAt: Date;
  expiresAt: Date;
  ipAddress: string | null;
  userAgent: string | null;
  current: boolean;
}

export default class SessionService {
  /**
   * Lists the current user's sessions through Better Auth. The raw session
   * token is never included in the response DTO. Better Auth returns the full
   * set, so pagination is applied after sorting.
   */
  static async list(
    headers: Headers,
    currentSessionId: string | undefined,
    page: number,
    pageSize: number
  ): Promise<PaginatedData<SessionDTO>> {
    const sessions = await auth.api.listSessions({ headers });

    const all = sessions
      .map((session) => ({
        id: Number(session.id),
        createdAt: session.createdAt,
        updatedAt: session.updatedAt,
        expiresAt: session.expiresAt,
        ipAddress: session.ipAddress ?? null,
        userAgent: session.userAgent ?? null,
        current: String(session.id) === String(currentSessionId),
      }))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    const { skip, take } = getPaginationWindow(page, pageSize);

    return paginate(all.slice(skip, skip + take), page, pageSize, all.length);
  }

  /**
   * Revokes one of the current user's sessions. Better Auth only returns the
   * caller's own sessions, so a known id belonging to another user resolves
   * to "not found" rather than being revoked.
   */
  static async revoke(headers: Headers, sessionId: number): Promise<void> {
    const sessions = await auth.api.listSessions({ headers });
    const target = sessions.find((session) => Number(session.id) === sessionId);

    if (!target) {
      throw new AppErrorHandler("Session not found", 404, "SESSION_NOT_FOUND");
    }

    await auth.api.revokeSession({
      body: { token: target.token },
      headers,
    });
  }
}
