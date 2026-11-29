/** Pagination metadata returned with every paginated list response. */
export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

/**
 * Consistent shape for paginated list data. Controllers place this inside the
 * standard `data` envelope field.
 */
export interface PaginatedData<T> {
  items: T[];
  pagination: PaginationMeta;
}
