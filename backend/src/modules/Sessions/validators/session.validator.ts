import { z } from "zod";
import { paginationQuerySchema } from "@shared/pagination/pagination";

export const sessionIdParamSchema = z.object({
  sessionId: z.coerce.number().int().positive(),
});

/** Sessions use the shared pagination conventions. */
export const sessionListQuerySchema = paginationQuerySchema;

export type SessionIdParam = z.infer<typeof sessionIdParamSchema>;
