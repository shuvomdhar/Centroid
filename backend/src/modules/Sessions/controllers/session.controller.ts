import { Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";
import ResponseHandler from "@utils/handlers/response.handlers";
import { validateSchema } from "@utils/helpers/validate.helper";
import SessionService from "../services/session.service";
import {
  sessionIdParamSchema,
  sessionListQuerySchema,
} from "../validators/session.validator";

export default class SessionController {
  static async index(req: Request, res: Response): Promise<any> {
    const { page, pageSize } = validateSchema(sessionListQuerySchema, req.query);
    const sessions = await SessionService.list(
      fromNodeHeaders(req.headers),
      (req as any).session?.id,
      page,
      pageSize
    );

    return ResponseHandler.sendPaginated(res, "Sessions retrieved", sessions);
  }

  static async destroy(req: Request, res: Response): Promise<any> {
    const { sessionId } = validateSchema(sessionIdParamSchema, req.params);

    await SessionService.revoke(fromNodeHeaders(req.headers), sessionId);

    return ResponseHandler.sendSuccess(res, "Session revoked");
  }
}
