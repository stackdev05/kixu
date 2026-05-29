import { useQuery } from "@tanstack/react-query";

import { listCategories } from "@/features/categories/api";
import { listTags } from "@/features/tags/api";

import { getGame, listGames } from "./api";
import type { GameDetail, ListGamesParams, ListGamesResponse } from "./types";

export function useGames(params: ListGamesParams) {
  return useQuery<ListGamesResponse>({
    queryKey: ["games", params],
    queryFn: () => listGames(params),
    placeholderData: (prev) => prev,
  });
}

export function useGameDetail(id: string | null) {
  return useQuery<GameDetail>({
    queryKey: ["games", "detail", id],
    queryFn: () => getGame(id as string),
    enabled: id !== null,
  });
}

export function useCategoryOptions() {
  return useQuery({
    queryKey: ["categories", "options"],
    queryFn: () => listCategories(),
    staleTime: 5 * 60 * 1000,
  });
}

export function useTagOptions() {
  return useQuery({
    queryKey: ["tags", "options"],
    queryFn: () => listTags(),
    staleTime: 5 * 60 * 1000,
  });
}
