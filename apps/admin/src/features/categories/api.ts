import { apiFetch, type PagedResponse } from "@/lib/api";

import type {
  BulkDeleteResult,
  Category,
  CategoryDeleteResult,
  CategoryImportItem,
  CategoryInput,
  CategoryUpdate,
  ImportCategoriesResult,
} from "./types";

export type { PagedResponse };

export function listCategories(params: { search?: string; page?: number; limit?: number; sort?: string; order?: string } = {}): Promise<PagedResponse<Category>> {
  return apiFetch<PagedResponse<Category>>("/admin/categories", {
    query: {
      search: params.search?.trim() || undefined,
      page: params.page,
      limit: params.limit,
      sort: params.sort,
      order: params.order,
    },
  });
}

export function createCategory(input: CategoryInput): Promise<Category> {
  return apiFetch<Category>("/admin/categories", {
    method: "POST",
    json: input,
  });
}

export function updateCategory(id: string, input: CategoryUpdate): Promise<Category> {
  return apiFetch<Category>(`/admin/categories/${id}`, {
    method: "PATCH",
    json: input,
  });
}

export function deleteCategory(id: string): Promise<CategoryDeleteResult> {
  return apiFetch<CategoryDeleteResult>(`/admin/categories/${id}`, { method: "DELETE" });
}

export function bulkDeleteCategories(ids: string[]): Promise<BulkDeleteResult> {
  return apiFetch<BulkDeleteResult>("/admin/categories/bulk-delete", { method: "POST", json: { ids } });
}

export function importCategories(items: CategoryImportItem[]): Promise<ImportCategoriesResult> {
  return apiFetch<ImportCategoriesResult>("/admin/categories/import", { method: "POST", json: { items } });
}
