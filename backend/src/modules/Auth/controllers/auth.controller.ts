import { Request, Response } from "express";
import prisma from "@core/config/prisma";
import ResponseHandler from "@utils/handlers/response.handlers";
import AccountStatusService from "../services/account-status.service";
import AuthService from "../services/auth.service";

export default class AuthController {
  static async me(req: Request, res: Response): Promise<any> {
    const userId = (req as any).userId;
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    return ResponseHandler.sendSuccess(res, "Current user", AuthService.toPublicUser(user));
  }

  /** Session + appearance in one response; used by the authenticated shell. */
  static async bootstrap(req: Request, res: Response): Promise<any> {
    const data = await AuthService.bootstrap((req as any).userId);
    return ResponseHandler.sendSuccess(res, "Session bootstrap", data);
  }

  /** Soft delete: keeps the row, archives the status and revokes sessions. */
  static async archive(req: Request, res: Response): Promise<any> {
    await AccountStatusService.archive((req as any).userId);
    return ResponseHandler.sendSuccess(res, "Account archived");
  }
}
