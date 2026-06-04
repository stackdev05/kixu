import { apiFetch } from "@/lib/api";

import type {
  BulkApplyResult,
  BulkDeleteGamesResult,
  BulkStatusResult,
  CreateGameInput,
  GameDetail,
  GameStatus,
  ListGamesParams,
  ListGamesResponse,
  UpdateGameInput,
} from "./types";

export function listGames(params: ListGamesParams): Promise<ListGamesResponse> {
  return apiFetch<ListGamesResponse>("/admin/games", {
    query: {
      search: params.search?.trim() || undefined,
      status: params.status,
      provider: params.provider,
      categoryId: params.categoryId,
      tagId: params.tagId,
      companyId: params.companyId,
      sort: params.sort,
      order: params.order,
      page: params.page,
      limit: params.limit,
    },
  });
}

export function getGame(id: string): Promise<GameDetail> {
  return apiFetch<GameDetail>(`/admin/games/${id}`);
}

export function createGame(input: CreateGameInput): Promise<GameDetail> {
  return apiFetch<GameDetail>("/admin/games", {
    method: "POST",
    json: input,
  });
}

export function updateGame(id: string, input: UpdateGameInput): Promise<GameDetail> {
  return apiFetch<GameDetail>(`/admin/games/${id}`, {
    method: "PATCH",
    json: input,
  });
}

export function updateGameStatus(id: string, status: GameStatus): Promise<GameDetail> {
  return apiFetch<GameDetail>(`/admin/games/${id}/status`, {
    method: "POST",
    json: { status },
  });
}

export function bulkSetStatus(gameIds: string[], status: GameStatus): Promise<BulkStatusResult> {
  return apiFetch<BulkStatusResult>('/admin/games/bulk-status', {
    method: 'POST',
    json: { gameIds, status },
  });
}

export function bulkApplyTags(gameIds: string[], tagIds: string[]): Promise<BulkApplyResult> {
  return apiFetch<BulkApplyResult>('/admin/games/bulk-apply-tags', {
    method: 'POST',
    json: { gameIds, tagIds },
  });
}

export function bulkApplyCategories(gameIds: string[], categoryIds: string[]): Promise<BulkApplyResult> {
  return apiFetch<BulkApplyResult>('/admin/games/bulk-apply-categories', {
    method: 'POST',
    json: { gameIds, categoryIds },
  });
}

export function deleteGame(id: string): Promise<void> {
  return apiFetch<void>(`/admin/games/${id}`, { method: 'DELETE' });
}

export function bulkDeleteGames(gameIds: string[]): Promise<BulkDeleteGamesResult> {
  return apiFetch<BulkDeleteGamesResult>('/admin/games/bulk-delete', {
    method: 'POST',
    json: { gameIds },
  });
}
