import { z } from "zod";
import type { PaginatedData, PaginationMeta } from "@shared/types/api.types";

/** Reusable Zod schema for `page` and `pageSize` query parameters. */
export const paginationQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

/** Prisma `skip`/`take` values for a validated page window. */
export function getPaginationWindow(page: number, pageSize: number) {
  return { skip: (page - 1) * pageSize, take: pageSize };
}

export function buildPaginationMeta(
  page: number,
  pageSize: number,
  total: number
): PaginationMeta {
  const totalPages = total === 0 ? 0 : Math.ceil(total / pageSize);

  return {
    page,
    pageSize,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1 && totalPages > 0,
  };
}

/** Wraps an already-sliced list with its pagination metadata. */
export function paginate<T>(
  items: T[],
  page: number,
  pageSize: number,
  total: number
): PaginatedData<T> {
  return { items, pagination: buildPaginationMeta(page, pageSize, total) };
}
