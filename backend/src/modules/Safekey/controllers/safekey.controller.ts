import { Request, Response } from "express";
import { z } from "zod";
import ResponseHandler from "@utils/handlers/response.handlers";
import { validateSchema } from "@utils/helpers/validate.helper";
import SafekeyService from "../services/safekey.service";
import {
  createColumnSchema,
  createFolderSchema,
  createItemSchema,
  folderListQuerySchema,
  itemListQuerySchema,
  reorderColumnsSchema,
  safekeyIdParam,
  searchQuerySchema,
  updateColumnSchema,
  updateFolderSchema,
  updateItemSchema,
} from "../validators/safekey.validator";

const folderIdParam = safekeyIdParam("folderId");
const columnIdParam = safekeyIdParam("columnId");
const itemIdParam = safekeyIdParam("itemId");

export default class SafekeyController {
  // Folders
  static async foldersIndex(req: Request, res: Response): Promise<any> {
    const query = validateSchema(folderListQuerySchema, req.query);
    const folders = await SafekeyService.listFolders((req as any).userId, query);
    return ResponseHandler.sendSuccess(res, "Vaults retrieved", folders);
  }

  static async foldersStore(req: Request, res: Response): Promise<any> {
    const input = validateSchema(createFolderSchema, req.body);
    const folder = await SafekeyService.createFolder((req as any).userId, input);
    return ResponseHandler.sendSuccess(res, "Vault created", folder);
  }

  static async foldersShow(req: Request, res: Response): Promise<any> {
    const { folderId } = validateSchema(folderIdParam, req.params);
    const folder = await SafekeyService.getFolder((req as any).userId, folderId);
    return ResponseHandler.sendSuccess(res, "Vault retrieved", folder);
  }

  static async foldersUpdate(req: Request, res: Response): Promise<any> {
    const { folderId } = validateSchema(folderIdParam, req.params);
    const input = validateSchema(updateFolderSchema, req.body);
    const folder = await SafekeyService.updateFolder(
      (req as any).userId,
      folderId,
      input
    );
    return ResponseHandler.sendSuccess(res, "Vault updated", folder);
  }

  static async foldersDestroy(req: Request, res: Response): Promise<any> {
    const { folderId } = validateSchema(folderIdParam, req.params);
    await SafekeyService.removeFolder((req as any).userId, folderId);
    return ResponseHandler.sendSuccess(res, "Vault deleted");
  }

  // Columns
  static async columnsIndex(req: Request, res: Response): Promise<any> {
    const { folderId } = validateSchema(folderIdParam, req.params);
    const status =
      req.query.status === "archived" ? "archived" : "active";
    const columns = await SafekeyService.listColumns(
      (req as any).userId,
      folderId,
      status
    );
    return ResponseHandler.sendSuccess(res, "Fields retrieved", columns);
  }

  static async columnsStore(req: Request, res: Response): Promise<any> {
    const { folderId } = validateSchema(folderIdParam, req.params);
    const input = validateSchema(createColumnSchema, req.body);
    const column = await SafekeyService.createColumn(
      (req as any).userId,
      folderId,
      input
    );
    return ResponseHandler.sendSuccess(res, "Field created", column);
  }

  static async columnsUpdate(req: Request, res: Response): Promise<any> {
    const { columnId } = validateSchema(columnIdParam, req.params);
    const input = validateSchema(updateColumnSchema, req.body);
    const column = await SafekeyService.updateColumn(
      (req as any).userId,
      columnId,
      input
    );
    return ResponseHandler.sendSuccess(res, "Field updated", column);
  }

  static async columnsDestroy(req: Request, res: Response): Promise<any> {
    const { columnId } = validateSchema(columnIdParam, req.params);
    await SafekeyService.deleteColumn((req as any).userId, columnId);
    return ResponseHandler.sendSuccess(res, "Field deleted");
  }

  static async columnsReorder(req: Request, res: Response): Promise<any> {
    const { folderId } = validateSchema(folderIdParam, req.params);
    const input = validateSchema(reorderColumnsSchema, req.body);
    const columns = await SafekeyService.reorderColumns(
      (req as any).userId,
      folderId,
      input
    );
    return ResponseHandler.sendSuccess(res, "Fields reordered", columns);
  }

  // Items
  static async itemsIndex(req: Request, res: Response): Promise<any> {
    const { folderId } = validateSchema(folderIdParam, req.params);
    const query = validateSchema(itemListQuerySchema, req.query);
    const items = await SafekeyService.listItems(
      (req as any).userId,
      folderId,
      query
    );
    return ResponseHandler.sendSuccess(res, "Entries retrieved", items);
  }

  static async itemsStore(req: Request, res: Response): Promise<any> {
    const { folderId } = validateSchema(folderIdParam, req.params);
    const input = validateSchema(createItemSchema, req.body);
    const item = await SafekeyService.createItem(
      (req as any).userId,
      folderId,
      input
    );
    return ResponseHandler.sendSuccess(res, "Entry created", item);
  }

  static async itemsShow(req: Request, res: Response): Promise<any> {
    const { itemId } = validateSchema(itemIdParam, req.params);
    const item = await SafekeyService.getItem((req as any).userId, itemId);
    return ResponseHandler.sendSuccess(res, "Entry retrieved", item);
  }

  static async itemsUpdate(req: Request, res: Response): Promise<any> {
    const { itemId } = validateSchema(itemIdParam, req.params);
    const input = validateSchema(updateItemSchema, req.body);
    const item = await SafekeyService.updateItem(
      (req as any).userId,
      itemId,
      input
    );
    return ResponseHandler.sendSuccess(res, "Entry updated", item);
  }

  static async itemsDestroy(req: Request, res: Response): Promise<any> {
    const { itemId } = validateSchema(itemIdParam, req.params);
    await SafekeyService.removeItem((req as any).userId, itemId);
    return ResponseHandler.sendSuccess(res, "Entry deleted");
  }

  static async itemsReveal(req: Request, res: Response): Promise<any> {
    const { itemId, columnId } = validateSchema(
      z.object({
        itemId: z.coerce.number().int().positive(),
        columnId: z.coerce.number().int().positive(),
      }),
      req.params
    );
    const value = await SafekeyService.revealValue(
      (req as any).userId,
      itemId,
      columnId
    );
    return ResponseHandler.sendSuccess(res, "Secret revealed", value);
  }

  static async search(req: Request, res: Response): Promise<any> {
    const query = validateSchema(searchQuerySchema, req.query);
    const items = await SafekeyService.search(
      (req as any).userId,
      query.q,
      query.limit
    );
    return ResponseHandler.sendSuccess(res, "Search complete", items);
  }
}
