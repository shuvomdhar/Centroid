import { apiFetch } from "./client";
import type {
  ContentStatus,
  PaginatedData,
  SafekeyColumnDTO,
  SafekeyColumnType,
  SafekeyFolderDTO,
  SafekeyItemDTO,
  SafekeySearchHit,
} from "./types";

export interface FoldersQuery {
  page?: number;
  pageSize?: number;
  status?: ContentStatus;
  search?: string;
}

export interface CreateFolderInput {
  name: string;
  description?: string;
  color?: string;
  icon?: string;
  template?: string;
}

export interface UpdateFolderInput {
  name?: string;
  description?: string;
  color?: string;
  icon?: string;
}

export interface CreateColumnInput {
  name: string;
  type?: SafekeyColumnType;
  isSecret?: boolean;
  isRequired?: boolean;
}

export interface UpdateColumnInput {
  name?: string;
  type?: SafekeyColumnType;
  isSecret?: boolean;
  isRequired?: boolean;
}

export interface ItemsQuery {
  page?: number;
  pageSize?: number;
  status?: ContentStatus;
  search?: string;
}

export interface ValuesInput {
  [columnId: string]: string;
}

export interface CreateItemInput {
  title: string;
  notes?: string;
  values?: ValuesInput;
}

export interface UpdateItemInput {
  title?: string;
  notes?: string;
  values?: ValuesInput;
}

function queryString(params: Record<string, string | number | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const result = search.toString();
  return result ? `?${result}` : "";
}

/** All Safekey calls are session-scoped; ownership is enforced by the API. */
export function listFolders(query: FoldersQuery = {}) {
  return apiFetch<PaginatedData<SafekeyFolderDTO>>(
    `/api/safekey/folders${queryString({ ...query })}`
  );
}

export function getFolder(folderId: number) {
  return apiFetch<SafekeyFolderDTO>(`/api/safekey/folders/${folderId}`);
}

export function createFolder(input: CreateFolderInput) {
  return apiFetch<SafekeyFolderDTO>("/api/safekey/folders", {
    method: "POST",
    body: input,
  });
}

export function updateFolder(folderId: number, input: UpdateFolderInput) {
  return apiFetch<SafekeyFolderDTO>(`/api/safekey/folders/${folderId}`, {
    method: "PATCH",
    body: input,
  });
}

/** Deleting archives the row so it is omitted from the active vault list. */
export function deleteFolder(folderId: number) {
  return apiFetch<null>(`/api/safekey/folders/${folderId}`, {
    method: "DELETE",
  });
}

export function listColumns(folderId: number, status: ContentStatus = "active") {
  return apiFetch<SafekeyColumnDTO[]>(
    `/api/safekey/folders/${folderId}/columns${queryString({ status })}`
  );
}

export function createColumn(folderId: number, input: CreateColumnInput) {
  return apiFetch<SafekeyColumnDTO>(`/api/safekey/folders/${folderId}/columns`, {
    method: "POST",
    body: input,
  });
}

export function updateColumn(columnId: number, input: UpdateColumnInput) {
  return apiFetch<SafekeyColumnDTO>(`/api/safekey/columns/${columnId}`, {
    method: "PATCH",
    body: input,
  });
}

export function deleteColumn(columnId: number) {
  return apiFetch<null>(`/api/safekey/columns/${columnId}`, {
    method: "DELETE",
  });
}

export function reorderColumns(folderId: number, ids: number[]) {
  return apiFetch<SafekeyColumnDTO[]>(
    `/api/safekey/folders/${folderId}/columns/order`,
    { method: "PUT", body: { ids } }
  );
}

export function listItems(folderId: number, query: ItemsQuery = {}) {
  return apiFetch<PaginatedData<SafekeyItemDTO>>(
    `/api/safekey/folders/${folderId}/items${queryString({ ...query })}`
  );
}

export function getItem(itemId: number) {
  return apiFetch<SafekeyItemDTO>(`/api/safekey/items/${itemId}`);
}

export function createItem(folderId: number, input: CreateItemInput) {
  return apiFetch<SafekeyItemDTO>(`/api/safekey/folders/${folderId}/items`, {
    method: "POST",
    body: input,
  });
}

export function updateItem(itemId: number, input: UpdateItemInput) {
  return apiFetch<SafekeyItemDTO>(`/api/safekey/items/${itemId}`, {
    method: "PATCH",
    body: input,
  });
}

export function deleteItem(itemId: number) {
  return apiFetch<null>(`/api/safekey/items/${itemId}`, { method: "DELETE" });
}

export function revealValue(itemId: number, columnId: number) {
  return apiFetch<{ value: string }>(
    `/api/safekey/items/${itemId}/reveal/${columnId}`
  );
}

export function searchSafekey(q: string, limit = 20) {
  return apiFetch<SafekeySearchHit[]>(
    `/api/safekey/search${queryString({ q, limit })}`
  );
}
