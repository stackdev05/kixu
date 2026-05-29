import { apiFetch } from "@/lib/api";

import type { Tag, TagDeleteResult, TagInput, TagUpdate } from "./types";

export function listTags(search?: string): Promise<Tag[]> {
  return apiFetch<Tag[]>("/admin/tags", {
    query: { search: search?.trim() || undefined },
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
  return apiFetch<TagDeleteResult>(`/admin/tags/${id}`, {
    method: "DELETE",
  });
}
