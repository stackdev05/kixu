import { apiFetch, type PagedResponse } from "@/lib/api";

import type {
  ClassificationRun,
  ClassificationRunKind,
  ClassificationRunStatus,
  ClassificationStatus,
  MappingRow,
  MappingsSummary,
  StartClassificationRunResult,
} from "./types";

const BASE = "/admin/classification";

export function getStatus(): Promise<ClassificationStatus> {
  return apiFetch<ClassificationStatus>(`${BASE}/status`);
}

export function getMappingsSummary(): Promise<MappingsSummary> {
  return apiFetch<MappingsSummary>(`${BASE}/mappings/summary`);
}

export interface ListMappingsParams {
  categoryId?: string;
  unmappedOnly?: boolean;
  nullOnly?: boolean;
  search?: string;
  page?: number;
  limit?: number;
}

export function listMappings(params: ListMappingsParams = {}): Promise<PagedResponse<MappingRow>> {
  return apiFetch<PagedResponse<MappingRow>>(`${BASE}/mappings`, {
    query: {
      categoryId: params.categoryId,
      unmappedOnly: params.unmappedOnly,
      nullOnly: params.nullOnly,
      search: params.search?.trim() || undefined,
      page: params.page,
      limit: params.limit,
    },
  });
}

export function overrideMapping(tagId: string, categoryId: string | null): Promise<MappingRow> {
  return apiFetch<MappingRow>(`${BASE}/mappings/${tagId}`, {
    method: "PATCH",
    json: { categoryId },
  });
}

export function clearMapping(tagId: string): Promise<void> {
  return apiFetch<void>(`${BASE}/mappings/${tagId}`, { method: "DELETE" });
}

export function startRun(kind: ClassificationRunKind): Promise<StartClassificationRunResult> {
  return apiFetch<StartClassificationRunResult>(`${BASE}/runs`, {
    method: "POST",
    json: { kind },
  });
}

export interface ListRunsParams {
  kind?: ClassificationRunKind;
  status?: ClassificationRunStatus;
  page?: number;
  limit?: number;
}

export function listRuns(params: ListRunsParams = {}): Promise<PagedResponse<ClassificationRun>> {
  return apiFetch<PagedResponse<ClassificationRun>>(`${BASE}/runs`, {
    query: {
      kind: params.kind,
      status: params.status,
      page: params.page,
      limit: params.limit,
    },
  });
}

export function getRun(id: string): Promise<ClassificationRun> {
  return apiFetch<ClassificationRun>(`${BASE}/runs/${id}`);
}
