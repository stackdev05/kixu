import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { listCategories } from "@/features/categories/api";
import { listTags } from "@/features/tags/api";

import {
  bulkApplyCategories,
  bulkApplyTags,
  bulkDeleteGames,
  bulkSetStatus,
  createGame,
  deleteGame,
  getGame,
  listGames,
  updateGame,
  updateGameStatus,
} from "./api";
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
    queryFn: async () => {
      const res = await listCategories({ limit: 2000 });
      return res.data;
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useTagOptions() {
  return useQuery({
    queryKey: ["tags", "options"],
    queryFn: async () => {
      const res = await listTags({ limit: 2000 });
      return res.data;
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateGame() {
  const qc = useQueryClient();
  return useMutation<GameDetail, Error, CreateGameInput>({
    mutationFn: (input) => createGame(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["games"] });
    },
  });
}

export function useUpdateGame(id: string) {
  const qc = useQueryClient();
  return useMutation<GameDetail, Error, UpdateGameInput>({
    mutationFn: (input) => updateGame(id, input),
    onSuccess: (data) => {
      qc.setQueryData(["games", "detail", id], data);
      void qc.invalidateQueries({ queryKey: ["games"] });
    },
  });
}

export function useUpdateGameStatus(id: string) {
  const qc = useQueryClient();
  return useMutation<GameDetail, Error, GameStatus>({
    mutationFn: (status) => updateGameStatus(id, status),
    onSuccess: (data) => {
      qc.setQueryData(["games", "detail", id], data);
      void qc.invalidateQueries({ queryKey: ["games"] });
    },
  });
}

export function useBulkSetStatus() {
  const qc = useQueryClient();
  return useMutation<BulkStatusResult, Error, { gameIds: string[]; status: GameStatus }>({
    mutationFn: ({ gameIds, status }) => bulkSetStatus(gameIds, status),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['games'] });
    },
  });
}

export function useBulkApplyTags() {
  const qc = useQueryClient();
  return useMutation<BulkApplyResult, Error, { gameIds: string[]; tagIds: string[] }>({
    mutationFn: ({ gameIds, tagIds }) => bulkApplyTags(gameIds, tagIds),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['games'] }); },
  });
}

export function useBulkApplyCategories() {
  const qc = useQueryClient();
  return useMutation<BulkApplyResult, Error, { gameIds: string[]; categoryIds: string[] }>({
    mutationFn: ({ gameIds, categoryIds }) => bulkApplyCategories(gameIds, categoryIds),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['games'] }); },
  });
}

export function useDeleteGame() {
  const qc = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: (id) => deleteGame(id),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['games'] }); },
  });
}

export function useBulkDeleteGames() {
  const qc = useQueryClient();
  return useMutation<BulkDeleteGamesResult, Error, string[]>({
    mutationFn: (gameIds) => bulkDeleteGames(gameIds),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['games'] }); },
  });
}

export function useCompanyOptions() {
  return useQuery<{ id: string; name: string; provider: string }[]>({
    queryKey: ["games", "company-options"],
    queryFn: () => apiFetch<{ id: string; name: string; provider: string }[]>("/admin/games/companies"),
    staleTime: 5 * 60 * 1000,
  });
}
