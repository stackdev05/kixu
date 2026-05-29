import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { createTag, deleteTag, listTags, updateTag } from "./api";
import type { Tag, TagDeleteResult, TagInput, TagUpdate } from "./types";

export const tagsKey = (search: string) => ["tags", { search }] as const;

export function useTags(search: string) {
  return useQuery<Tag[]>({
    queryKey: tagsKey(search),
    queryFn: () => listTags(search),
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
