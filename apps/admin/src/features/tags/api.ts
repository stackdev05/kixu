import { apiFetch, type PagedResponse } from "@/lib/api";

import type { BulkDeleteResult, MergeResult, MergeTarget, Tag, TagDeleteResult, TagInput, TagUpdate } from "./types";

export type { PagedResponse };

export function listTags(params: { search?: string; page?: number; limit?: number; sort?: string; order?: string } = {}): Promise<PagedResponse<Tag>> {
  return apiFetch<PagedResponse<Tag>>("/admin/tags", {
    query: {
      search: params.search?.trim() || undefined,
      page: params.page,
      limit: params.limit,
      sort: params.sort,
      order: params.order,
    },
  });
}

export function createTag(input: TagInput): Promise<Tag> {
  return apiFetch<Tag>("/admin/tags", {
    method: "POST",
    json: input,
  });
}

export function updateTag(id: string, input: TagUpdate): Promise<Tag> {
  return apiFetch<Tag>(`/admin/tags/${id}`, {
    method: "PATCH",
    json: input,
  });
}

export function deleteTag(id: string): Promise<TagDeleteResult> {
  return apiFetch<TagDeleteResult>(`/admin/tags/${id}`, { method: "DELETE" });
}

export function mergeTags(sourceIds: string[], target: MergeTarget): Promise<MergeResult> {
  return apiFetch<MergeResult>("/admin/tags/merge", { method: "POST", json: { sourceIds, target } });
}

export function bulkDeleteTags(ids: string[]): Promise<BulkDeleteResult> {
  return apiFetch<BulkDeleteResult>("/admin/tags/bulk-delete", { method: "POST", json: { ids } });
}
