import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  bulkDeleteCategories,
  createCategory,
  deleteCategory,
  listCategories,
  mergeCategories,
  updateCategory,
  type PagedResponse,
} from "./api";
import type { CategoriesFilterParams } from "./useCategoriesFilters";
import type {
  BulkDeleteResult,
  Category,
  CategoryDeleteResult,
  CategoryInput,
  CategoryUpdate,
  MergeResult,
  MergeTarget,
} from "./types";

export function useCategories(params: CategoriesFilterParams) {
  return useQuery<PagedResponse<Category>>({
    queryKey: ["categories", params],
    queryFn: () => listCategories(params),
    placeholderData: keepPreviousData,
  });
}

export function useCategoryOptions() {
  return useQuery<Category[]>({
    queryKey: ["categories", "options"],
    queryFn: async () => {
      const res = await listCategories({ limit: 2000 });
      return res.data;
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CategoryInput) => createCategory(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["categories"] });
    },
  });
}

export function useUpdateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: CategoryUpdate }) =>
      updateCategory(id, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["categories"] });
    },
  });
}

export function useDeleteCategory() {
  const qc = useQueryClient();
  return useMutation<CategoryDeleteResult, Error, string>({
    mutationFn: (id) => deleteCategory(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["categories"] });
    },
  });
}

export function useMergeCategories() {
  const qc = useQueryClient();
  return useMutation<MergeResult, Error, { sourceIds: string[]; target: MergeTarget }>({
    mutationFn: ({ sourceIds, target }) => mergeCategories(sourceIds, target),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["categories"] });
    },
  });
}

export function useBulkDeleteCategories() {
  const qc = useQueryClient();
  return useMutation<BulkDeleteResult, Error, string[]>({
    mutationFn: (ids) => bulkDeleteCategories(ids),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["categories"] });
    },
  });
}
