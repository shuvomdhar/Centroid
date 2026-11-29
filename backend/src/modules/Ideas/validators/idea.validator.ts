import { z } from "zod";
import { paginationQuerySchema } from "@shared/pagination/pagination";

export const IDEA_STATUSES = [
  "planned",
  "in_progress",
  "feature_request",
  "completed",
] as const;

export const ideaStatusSchema = z.enum(IDEA_STATUSES);
export const contentStatusSchema = z.enum(["active", "archived"]);

export const ideaIdParamSchema = z.object({
  ideaId: z.coerce.number().int().positive(),
});

export const ideaListQuerySchema = paginationQuerySchema.extend({
  // `status` is the record lifecycle; `boardStatus` is the board column.
  status: contentStatusSchema.default("active"),
  boardStatus: ideaStatusSchema.optional(),
  search: z.string().trim().min(1).max(100).optional(),
});

const descriptionSchema = z
  .string()
  .max(20_000, "Description must be at most 20000 characters")
  .optional()
  .default("");

const descriptionTextSchema = z
  .string()
  .max(20_000, "Description text must be at most 20000 characters")
  .optional()
  .default("");

const positionSchema = z
  .number()
  .int()
  .min(0)
  .max(1_000_000)
  .optional()
  .default(0);

// Lifecycle `status` is never accepted from clients: creating always produces
// an active idea and deleting is the only way to archive it.
export const createIdeaSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Title is required")
      .max(200, "Title must be at most 200 characters"),
    description: descriptionSchema,
    descriptionText: descriptionTextSchema,
    boardStatus: ideaStatusSchema.optional().default("planned"),
    position: positionSchema,
  })
  .strict();

export const updateIdeaSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Title is required")
      .max(200, "Title must be at most 200 characters")
      .optional(),
    description: z
      .string()
      .max(20_000, "Description must be at most 20000 characters")
      .optional(),
    descriptionText: z
      .string()
      .max(20_000, "Description text must be at most 20000 characters")
      .optional(),
    boardStatus: ideaStatusSchema.optional(),
    position: z.number().int().min(0).max(1_000_000).optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.title !== undefined ||
      data.description !== undefined ||
      data.descriptionText !== undefined ||
      data.boardStatus !== undefined ||
      data.position !== undefined,
    { message: "At least one idea field is required" }
  );

export const moveIdeaSchema = z
  .object({
    boardStatus: ideaStatusSchema,
    position: z.number().int().min(0).max(1_000_000).optional(),
  })
  .strict();

export type IdeaListQuery = z.infer<typeof ideaListQuerySchema>;
export type CreateIdeaInput = z.infer<typeof createIdeaSchema>;
export type UpdateIdeaInput = z.infer<typeof updateIdeaSchema>;
export type MoveIdeaInput = z.infer<typeof moveIdeaSchema>;
