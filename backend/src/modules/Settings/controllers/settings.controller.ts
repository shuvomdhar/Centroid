import { Request, Response } from "express";
import ResponseHandler from "@utils/handlers/response.handlers";
import SettingsService from "../services/settings.service";
import { updateAppearanceSchema } from "../validators/settings.validator";

export default class SettingsController {
  static async showAppearance(req: Request, res: Response): Promise<any> {
    const appearance = await SettingsService.getAppearance((req as any).userId);

    return ResponseHandler.sendSuccess(
      res,
      "Appearance preference retrieved",
      appearance
    );
  }

  static async updateAppearance(req: Request, res: Response): Promise<any> {
    const input = updateAppearanceSchema.parse(req.body);
    const appearance = await SettingsService.updateAppearance(
      (req as any).userId,
      input.theme
    );

    return ResponseHandler.sendSuccess(
      res,
      "Appearance preference updated",
      appearance
    );
  }
}
