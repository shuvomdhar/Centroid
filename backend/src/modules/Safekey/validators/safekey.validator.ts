import { z } from "zod";
import { paginationQuerySchema } from "@shared/pagination/pagination";
import {
  SAFEKEY_COLORS,
  SAFEKEY_COLUMN_TYPES,
  SAFEKEY_ICONS,
  SAFEKEY_TEMPLATES,
} from "../lib/templates";

const positiveId = z.coerce.number().int().positive();

export const safekeyIdParam = (name: string) =>
  z.object({ [name]: positiveId });

export const folderListQuerySchema = paginationQuerySchema.extend({
  status: z.enum(["active", "archived"]).default("active"),
  search: z.string().trim().min(1).max(100).optional(),
});

export const createFolderSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(60),
    description: z.string().max(240).optional().default(""),
    color: z.enum(SAFEKEY_COLORS).optional().default("olive"),
    icon: z.enum(SAFEKEY_ICONS).optional().default("folder"),
    template: z
      .enum(Object.keys(SAFEKEY_TEMPLATES) as [string, ...string[]])
      .optional()
      .default("blank"),
  })
  .strict();

export const updateFolderSchema = z
  .object({
    name: z.string().trim().min(1).max(60).optional(),
    description: z.string().max(240).optional(),
    color: z.enum(SAFEKEY_COLORS).optional(),
    icon: z.enum(SAFEKEY_ICONS).optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.name !== undefined ||
      data.description !== undefined ||
      data.color !== undefined ||
      data.icon !== undefined,
    { message: "At least one folder field is required" }
  );

export const createColumnSchema = z
  .object({
    name: z.string().trim().min(1, "Column name is required").max(40),
    type: z.enum(SAFEKEY_COLUMN_TYPES).optional().default("text"),
    isSecret: z.boolean().optional().default(false),
    isRequired: z.boolean().optional().default(false),
  })
  .strict();

export const updateColumnSchema = z
  .object({
    name: z.string().trim().min(1).max(40).optional(),
    type: z.enum(SAFEKEY_COLUMN_TYPES).optional(),
    isSecret: z.boolean().optional(),
    isRequired: z.boolean().optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.name !== undefined ||
      data.type !== undefined ||
      data.isSecret !== undefined ||
      data.isRequired !== undefined,
    { message: "At least one column field is required" }
  );

export const reorderColumnsSchema = z
  .object({ ids: z.array(positiveId).min(1) })
  .strict();

const valuesSchema = z.record(z.string(), z.string().max(20_000));

export const createItemSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required").max(120),
    notes: z.string().max(5_000).optional().default(""),
    values: valuesSchema.optional().default({}),
  })
  .strict();

export const updateItemSchema = z
  .object({
    title: z.string().trim().min(1).max(120).optional(),
    notes: z.string().max(5_000).optional(),
    values: valuesSchema.optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.title !== undefined ||
      data.notes !== undefined ||
      data.values !== undefined,
    { message: "At least one item field is required" }
  );

export const itemListQuerySchema = paginationQuerySchema.extend({
  status: z.enum(["active", "archived"]).default("active"),
  search: z.string().trim().min(1).max(100).optional(),
});

export const searchQuerySchema = z
  .object({
    q: z.string().trim().max(120).optional().default(""),
    limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  })
  .strict();

export type FolderListQuery = z.infer<typeof folderListQuerySchema>;
export type CreateFolderInput = z.infer<typeof createFolderSchema>;
export type UpdateFolderInput = z.infer<typeof updateFolderSchema>;
export type CreateColumnInput = z.infer<typeof createColumnSchema>;
export type UpdateColumnInput = z.infer<typeof updateColumnSchema>;
export type ReorderColumnsInput = z.infer<typeof reorderColumnsSchema>;
export type CreateItemInput = z.infer<typeof createItemSchema>;
export type UpdateItemInput = z.infer<typeof updateItemSchema>;
export type ItemListQuery = z.infer<typeof itemListQuerySchema>;
export type SearchQuery = z.infer<typeof searchQuerySchema>;
