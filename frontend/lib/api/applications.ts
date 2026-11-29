import { apiFetch } from "./client";
import type { ApplicationDTO, PaginatedData } from "./types";

export interface ApplicationQuery {
  page?: number;
  pageSize?: number;
}

function buildQuery(query: ApplicationQuery): string {
  const params = new URLSearchParams();

  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.pageSize !== undefined) {
    params.set("pageSize", String(query.pageSize));
  }

  const serialized = params.toString();
  return serialized ? `?${serialized}` : "";
}

/** Read-only registry client (no create/update/delete helpers by design). */
export function listApplications(query: ApplicationQuery = {}) {
  return apiFetch<PaginatedData<ApplicationDTO>>(
    `/api/applications${buildQuery(query)}`
  );
}

export function getApplication(key: string) {
  return apiFetch<ApplicationDTO>(
    `/api/applications/${encodeURIComponent(key)}`
  );
}
