import { Request, Response } from "express";
import ResponseHandler from "@utils/handlers/response.handlers";
import { validateSchema } from "@utils/helpers/validate.helper";
import IdeaService from "../services/idea.service";
import {
  createIdeaSchema,
  ideaIdParamSchema,
  ideaListQuerySchema,
  moveIdeaSchema,
  updateIdeaSchema,
} from "../validators/idea.validator";

export default class IdeaController {
  static async index(req: Request, res: Response): Promise<any> {
    const query = validateSchema(ideaListQuerySchema, req.query);
    const ideas = await IdeaService.list((req as any).userId, query);
    return ResponseHandler.sendPaginated(res, "Ideas retrieved", ideas);
  }

  static async store(req: Request, res: Response): Promise<any> {
    const input = validateSchema(createIdeaSchema, req.body);
    const idea = await IdeaService.create((req as any).userId, input);
    return ResponseHandler.sendSuccess(res, "Idea created", idea);
  }

  static async show(req: Request, res: Response): Promise<any> {
    const { ideaId } = validateSchema(ideaIdParamSchema, req.params);
    const idea = await IdeaService.get((req as any).userId, ideaId);
    return ResponseHandler.sendSuccess(res, "Idea retrieved", idea);
  }

  static async update(req: Request, res: Response): Promise<any> {
    const { ideaId } = validateSchema(ideaIdParamSchema, req.params);
    const input = validateSchema(updateIdeaSchema, req.body);
    const idea = await IdeaService.update((req as any).userId, ideaId, input);
    return ResponseHandler.sendSuccess(res, "Idea updated", idea);
  }

  static async move(req: Request, res: Response): Promise<any> {
    const { ideaId } = validateSchema(ideaIdParamSchema, req.params);
    const input = validateSchema(moveIdeaSchema, req.body);
    const idea = await IdeaService.move((req as any).userId, ideaId, input);
    return ResponseHandler.sendSuccess(res, "Idea moved", idea);
  }

  static async destroy(req: Request, res: Response): Promise<any> {
    const { ideaId } = validateSchema(ideaIdParamSchema, req.params);
    await IdeaService.remove((req as any).userId, ideaId);
    return ResponseHandler.sendSuccess(res, "Idea deleted");
  }
}
