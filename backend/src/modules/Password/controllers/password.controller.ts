import { Request, Response } from "express";
import ResponseHandler from "@utils/handlers/response.handlers";
import { validateSchema } from "@utils/helpers/validate.helper";
import PasswordService from "../services/password.service";
import {
  changePasswordSchema,
  verifyEmailSchema,
} from "../validators/password.validator";

export default class PasswordController {
  static async verify(req: Request, res: Response): Promise<any> {
    const input = validateSchema(verifyEmailSchema, req.body);
    const result = await PasswordService.verify((req as any).userId, input);
    return ResponseHandler.sendSuccess(res, "Email verified", result);
  }

  static async change(req: Request, res: Response): Promise<any> {
    const input = validateSchema(changePasswordSchema, req.body);
    const result = await PasswordService.change((req as any).userId, input);
    return ResponseHandler.sendSuccess(res, "Password updated", result);
  }
}
