import { Request, Response } from "express";
import ResponseHandler from "@utils/handlers/response.handlers";
import { validateSchema } from "@utils/helpers/validate.helper";
import { paginationQuerySchema } from "@shared/pagination/pagination";
import ApplicationService from "../services/application.service";
import { applicationKeyParamSchema } from "../validators/application.validator";

export default class ApplicationController {
  static async index(req: Request, res: Response): Promise<any> {
    const { page, pageSize } = validateSchema(paginationQuerySchema, req.query);
    const applications = await ApplicationService.list(page, pageSize);

    return ResponseHandler.sendPaginated(
      res,
      "Applications retrieved",
      applications
    );
  }

  static async show(req: Request, res: Response): Promise<any> {
    const { key } = validateSchema(applicationKeyParamSchema, req.params);
    const application = await ApplicationService.getByKey(key);

    return ResponseHandler.sendSuccess(
      res,
      "Application retrieved",
      application
    );
  }
}
