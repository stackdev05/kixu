import { apiFetch, type PagedResponse } from "@/lib/api";
import type { IngestRun, ProviderName, RunStatus } from "./types";

export interface ListRunsParams {
  page?: number;
  limit?: number;
  provider?: ProviderName;
  status?: RunStatus;
}

export function startRun(provider: ProviderName): Promise<IngestRun> {
  return apiFetch<IngestRun>("/admin/ingest/runs", {
    method: "POST",
    json: { provider },
  });
}

export function listRuns(params: ListRunsParams = {}): Promise<PagedResponse<IngestRun>> {
  return apiFetch<PagedResponse<IngestRun>>("/admin/ingest/runs", {
    query: {
      page: params.page,
      limit: params.limit,
      provider: params.provider,
      status: params.status,
    },
  });
}

export function getRun(id: string): Promise<IngestRun> {
  return apiFetch<IngestRun>(`/admin/ingest/runs/${id}`);
}
