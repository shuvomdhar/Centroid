import { apiFetch } from "./client";
import type { ContentStatus, NoteDTO, PaginatedData } from "./types";

export interface NotesQuery {
  page?: number;
  pageSize?: number;
  status?: ContentStatus;
  search?: string;
}

export interface CreateNoteInput {
  title: string;
  content?: string;
}

export type UpdateNoteInput = Partial<CreateNoteInput>;

function buildQuery(query: NotesQuery): string {
  const params = new URLSearchParams();

  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.pageSize !== undefined) {
    params.set("pageSize", String(query.pageSize));
  }
  if (query.status) params.set("status", query.status);

  // The backend rejects an empty search value, so only send a trimmed term.
  const search = query.search?.trim();
  if (search) params.set("search", search);

  const serialized = params.toString();
  return serialized ? `?${serialized}` : "";
}

/** Notes are always scoped to the signed-in user by the backend. */
export function listNotes(query: NotesQuery = {}) {
  return apiFetch<PaginatedData<NoteDTO>>(`/api/notes${buildQuery(query)}`);
}

export function getNote(noteId: number) {
  return apiFetch<NoteDTO>(`/api/notes/${noteId}`);
}

export function createNote(input: CreateNoteInput) {
  return apiFetch<NoteDTO>("/api/notes", { method: "POST", body: input });
}

export function updateNote(noteId: number, input: UpdateNoteInput) {
  return apiFetch<NoteDTO>(`/api/notes/${noteId}`, {
    method: "PATCH",
    body: input,
  });
}

export function deleteNote(noteId: number) {
  return apiFetch<null>(`/api/notes/${noteId}`, { method: "DELETE" });
}
