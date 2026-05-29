import { apiFetch } from "@/lib/api";

import type { GameDetail, ListGamesParams, ListGamesResponse } from "./types";

export function listGames(params: ListGamesParams): Promise<ListGamesResponse> {
  return apiFetch<ListGamesResponse>("/admin/games", {
    query: {
      search: params.search?.trim() || undefined,
      status: params.status,
      provider: params.provider,
      categoryId: params.categoryId,
      tagId: params.tagId,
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
