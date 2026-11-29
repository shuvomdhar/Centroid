import { apiFetch } from "./client";
import type {
  ContentStatus,
  IdeaDTO,
  IdeaStatus,
  PaginatedData,
} from "./types";

export interface IdeasQuery {
  page?: number;
  pageSize?: number;
  status?: ContentStatus;
  boardStatus?: IdeaStatus;
  search?: string;
}

export interface CreateIdeaInput {
  title: string;
  description?: string;
  descriptionText?: string;
  boardStatus?: IdeaStatus;
  position?: number;
}

export type UpdateIdeaInput = Partial<CreateIdeaInput>;

function buildQuery(query: IdeasQuery): string {
  const params = new URLSearchParams();

  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.pageSize !== undefined) {
    params.set("pageSize", String(query.pageSize));
  }
  if (query.status) params.set("status", query.status);
  if (query.boardStatus) params.set("boardStatus", query.boardStatus);
  const search = query.search?.trim();
  if (search) params.set("search", search);

  const serialized = params.toString();
  return serialized ? `?${serialized}` : "";
}

/** Ideas are scoped to the signed-in user by the backend. */
export function listIdeas(query: IdeasQuery = {}) {
  return apiFetch<PaginatedData<IdeaDTO>>(`/api/ideas${buildQuery(query)}`);
}

export function getIdea(ideaId: number) {
  return apiFetch<IdeaDTO>(`/api/ideas/${ideaId}`);
}

export function createIdea(input: CreateIdeaInput) {
  return apiFetch<IdeaDTO>("/api/ideas", { method: "POST", body: input });
}

export function updateIdea(ideaId: number, input: UpdateIdeaInput) {
  return apiFetch<IdeaDTO>(`/api/ideas/${ideaId}`, {
    method: "PATCH",
    body: input,
  });
}

export function moveIdea(ideaId: number, boardStatus: IdeaStatus) {
  return apiFetch<IdeaDTO>(`/api/ideas/${ideaId}/move`, {
    method: "PATCH",
    body: { boardStatus },
  });
}

export function deleteIdea(ideaId: number) {
  return apiFetch<null>(`/api/ideas/${ideaId}`, { method: "DELETE" });
}
