import { Request, Response } from "express";
import ResponseHandler from "@utils/handlers/response.handlers";
import { validateSchema } from "@utils/helpers/validate.helper";
import NoteService from "../services/note.service";
import {
  createNoteSchema,
  noteIdParamSchema,
  noteListQuerySchema,
  updateNoteSchema,
} from "../validators/note.validator";

export default class NoteController {
  static async index(req: Request, res: Response): Promise<any> {
    const query = validateSchema(noteListQuerySchema, req.query);
    const notes = await NoteService.list((req as any).userId, query);

    return ResponseHandler.sendPaginated(res, "Notes retrieved", notes);
  }

  static async store(req: Request, res: Response): Promise<any> {
    const input = validateSchema(createNoteSchema, req.body);
    const note = await NoteService.create((req as any).userId, input);

    return ResponseHandler.sendSuccess(res, "Note created", note);
  }

  static async show(req: Request, res: Response): Promise<any> {
    const { noteId } = validateSchema(noteIdParamSchema, req.params);
    const note = await NoteService.get((req as any).userId, noteId);

    return ResponseHandler.sendSuccess(res, "Note retrieved", note);
  }

  static async update(req: Request, res: Response): Promise<any> {
    const { noteId } = validateSchema(noteIdParamSchema, req.params);
    const input = validateSchema(updateNoteSchema, req.body);
    const note = await NoteService.update((req as any).userId, noteId, input);

    return ResponseHandler.sendSuccess(res, "Note updated", note);
  }

  static async destroy(req: Request, res: Response): Promise<any> {
    const { noteId } = validateSchema(noteIdParamSchema, req.params);

    await NoteService.remove((req as any).userId, noteId);

    return ResponseHandler.sendSuccess(res, "Note deleted");
  }
}
