import { apiFetch } from "@/lib/api";

import type {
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
