import { apiFetch } from "@/lib/api";

import type { Category, CategoryInput, CategoryUpdate } from "./types";

export function listCategories(search?: string): Promise<Category[]> {
  return apiFetch<Category[]>("/admin/categories", {
    query: { search: search?.trim() || undefined },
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

export function deleteCategory(id: string): Promise<void> {
  return apiFetch<void>(`/admin/categories/${id}`, {
    method: "DELETE",
  });
}
