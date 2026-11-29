import { Request, Response } from "express";
import ResponseHandler from "@utils/handlers/response.handlers";
import HealthService from "../services/health.service";
import { healthQuerySchema } from "../validators/health.validator";

export default class HealthController {
  static async index(req: Request, res: Response): Promise<any> {
    const query = healthQuerySchema.parse(req.query);
    const data = HealthService.getStatus(query.verbose === "true");

    return ResponseHandler.sendSuccess(res, "Service is healthy", data);
  }

  static async ready(_req: Request, res: Response): Promise<any> {
    const ready = await HealthService.isReady();

    if (!ready) {
      return ResponseHandler.sendError(
        res,
        "Service not ready",
        null,
        "NOT_READY",
        503
      );
    }

    return ResponseHandler.sendSuccess(res, "Service is ready", { ready: true });
  }
}
