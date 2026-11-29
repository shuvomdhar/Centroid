import { z } from "zod";
import { paginationQuerySchema } from "@shared/pagination/pagination";

export const noteIdParamSchema = z.object({
  noteId: z.coerce.number().int().positive(),
});

export const contentStatusSchema = z.enum(["active", "archived"]);

export const noteListQuerySchema = paginationQuerySchema.extend({
  // `archived` records are the notes a user has deleted; they stay visible in
  // the Deleted view but are excluded from the default Active list.
  status: contentStatusSchema.default("active"),
  search: z.string().trim().min(1).max(100).optional(),
});

// Status is never accepted from clients. Creating always produces an active
// note and deleting is the only way to archive it.
export const createNoteSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Title is required")
      .max(200, "Title must be at most 200 characters"),
    content: z
      .string()
      .max(20000, "Content must be at most 20000 characters")
      .optional()
      .default(""),
  })
  .strict();

export const updateNoteSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Title is required")
      .max(200, "Title must be at most 200 characters")
      .optional(),
    content: z
      .string()
      .max(20000, "Content must be at most 20000 characters")
      .optional(),
  })
  .strict()
  .refine((data) => data.title !== undefined || data.content !== undefined, {
    message: "At least one note field is required",
  });

export type NoteListQuery = z.infer<typeof noteListQuerySchema>;
export type CreateNoteInput = z.infer<typeof createNoteSchema>;
export type UpdateNoteInput = z.infer<typeof updateNoteSchema>;
