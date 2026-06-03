import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { bulkDeleteTags, createTag, deleteTag, listTags, mergeTags, updateTag, type PagedResponse } from "./api";
import type { TagsFilterParams } from "./useTagsFilters";
import type { BulkDeleteResult, MergeResult, MergeTarget, Tag, TagDeleteResult, TagInput, TagUpdate } from "./types";

export function useTags(params: TagsFilterParams) {
  return useQuery<PagedResponse<Tag>>({
    queryKey: ["tags", params],
    queryFn: () => listTags(params),
    placeholderData: keepPreviousData,
  });
}

export function useTagOptions() {
  return useQuery<Tag[]>({
    queryKey: ["tags", "options"],
    queryFn: async () => {
      const res = await listTags({ limit: 2000 });
      return res.data;
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateTag() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: TagInput) => createTag(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["tags"] });
    },
  });
}

export function useUpdateTag() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: TagUpdate }) => updateTag(id, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["tags"] });
    },
  });
}

export function useDeleteTag() {
  const qc = useQueryClient();
  return useMutation<TagDeleteResult, Error, string>({
    mutationFn: (id) => deleteTag(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["tags"] });
    },
  });
}

export function useMergeTags() {
  const qc = useQueryClient();
  return useMutation<MergeResult, Error, { sourceIds: string[]; target: MergeTarget }>({
    mutationFn: ({ sourceIds, target }) => mergeTags(sourceIds, target),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["tags"] });
    },
  });
}

export function useBulkDeleteTags() {
  const qc = useQueryClient();
  return useMutation<BulkDeleteResult, Error, string[]>({
    mutationFn: (ids) => bulkDeleteTags(ids),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["tags"] });
    },
  });
}
