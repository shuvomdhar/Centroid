import { Request, Response } from "express";
import ResponseHandler from "@utils/handlers/response.handlers";
import ProfileService from "../services/profile.service";
import { updateProfileSchema } from "../validators/profile.validator";

export default class ProfileController {
  static async show(req: Request, res: Response): Promise<any> {
    const profile = await ProfileService.getProfile((req as any).userId);

    return ResponseHandler.sendSuccess(res, "Profile retrieved", profile);
  }

  static async update(req: Request, res: Response): Promise<any> {
    const input = updateProfileSchema.parse(req.body);
    const profile = await ProfileService.updateProfile(
      (req as any).userId,
      input
    );

    return ResponseHandler.sendSuccess(res, "Profile updated", profile);
  }
}
