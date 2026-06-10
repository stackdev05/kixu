import { apiFetch } from "@/lib/api";

import type {
  CategoryLayoutItem,
  GameLayoutItem,
  UpdateCategoryTileInput,
  UpdateGameTileInput,
} from "./types";

export function listGameLayout(): Promise<GameLayoutItem[]> {
  return apiFetch<GameLayoutItem[]>("/admin/layout/landing/games");
}

export function addGameLayoutItem(): Promise<GameLayoutItem> {
  return apiFetch<GameLayoutItem>("/admin/layout/landing/games", { method: "POST" });
}

export function updateGameLayoutItem(
  id: string,
  input: UpdateGameTileInput,
): Promise<GameLayoutItem> {
  return apiFetch<GameLayoutItem>(`/admin/layout/landing/games/${id}`, {
    method: "PATCH",
    json: input,
  });
}

export function deleteGameLayoutItem(id: string): Promise<void> {
  return apiFetch<void>(`/admin/layout/landing/games/${id}`, { method: "DELETE" });
}

export function reorderGameLayoutItems(orderedIds: string[]): Promise<void> {
  return apiFetch<void>("/admin/layout/landing/games/order", {
    method: "PUT",
    json: { orderedIds },
  });
}

export function listCategoryLayout(): Promise<CategoryLayoutItem[]> {
  return apiFetch<CategoryLayoutItem[]>("/admin/layout/landing/categories");
}

export function addCategoryLayoutItem(): Promise<CategoryLayoutItem> {
  return apiFetch<CategoryLayoutItem>("/admin/layout/landing/categories", { method: "POST" });
}

export function updateCategoryLayoutItem(
  id: string,
  input: UpdateCategoryTileInput,
): Promise<CategoryLayoutItem> {
  return apiFetch<CategoryLayoutItem>(`/admin/layout/landing/categories/${id}`, {
    method: "PATCH",
    json: input,
  });
}

export function deleteCategoryLayoutItem(id: string): Promise<void> {
  return apiFetch<void>(`/admin/layout/landing/categories/${id}`, { method: "DELETE" });
}

export function reorderCategoryLayoutItems(orderedIds: string[]): Promise<void> {
  return apiFetch<void>("/admin/layout/landing/categories/order", {
    method: "PUT",
    json: { orderedIds },
  });
}
