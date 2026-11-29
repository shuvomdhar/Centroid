import { Request, Response, NextFunction } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "@core/config/auth";
import ResponseHandler from "@utils/handlers/response.handlers";
import { markAuthStart, markAuthEnd } from "@shared/middleware/timing.middleware";
import AccountStatusService from "@modules/Auth/services/account-status.service";

/**
 * Resolves the Better Auth session for the request and attaches the
 * authenticated user and session. Rejects requests without a valid session.
 */
export const requireAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<any> => {
  markAuthStart(req);

  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session) {
      markAuthEnd(req);
      return ResponseHandler.sendUnauthorized(
        res,
        "Authentication required",
        "UNAUTHENTICATED"
      );
    }

    const userId = Number(session.user.id);
    if (await AccountStatusService.isArchived(userId)) {
      markAuthEnd(req);
      return ResponseHandler.sendError(
        res,
        "This account has been archived.",
        null,
        "ACCOUNT_ARCHIVED",
        403
      );
    }

    (req as any).user = session.user;
    (req as any).session = session.session;
    (req as any).userId = userId;
    markAuthEnd(req);

    return next();
  } catch (err) {
    markAuthEnd(req);
    return next(err);
  }
};
