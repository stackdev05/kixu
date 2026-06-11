import { apiFetch, apiFetchMultipart, type PagedResponse } from "@/lib/api";
import type { IngestRun, ProviderName, RunStatus, StartRunResult } from "./types";

export interface ListRunsParams {
  page?: number;
  limit?: number;
  provider?: ProviderName;
  status?: RunStatus;
}

export function startRun(provider: ProviderName, file?: File): Promise<StartRunResult> {
  if (file) {
    const formData = new FormData();
    formData.append("provider", provider);
    formData.append("file", file);
    return apiFetchMultipart<StartRunResult>("/admin/ingest/runs", formData);
  }
  return apiFetch<StartRunResult>("/admin/ingest/runs", { method: "POST", json: { provider } });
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
