import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  addCategoryLayoutItem,
  addGameLayoutItem,
  deleteCategoryLayoutItem,
  deleteGameLayoutItem,
  listCategoryLayout,
  listGameLayout,
  reorderCategoryLayoutItems,
  reorderGameLayoutItems,
  updateCategoryLayoutItem,
  updateGameLayoutItem,
} from "./api";
import type {
  CategoryLayoutItem,
  GameLayoutItem,
  UpdateCategoryTileInput,
  UpdateGameTileInput,
} from "./types";

const GAMES_KEY = ["layout-landing", "games"];
const CATEGORIES_KEY = ["layout-landing", "categories"];

export function useGameLayout(enabled = true) {
  return useQuery<GameLayoutItem[]>({ queryKey: GAMES_KEY, queryFn: listGameLayout, enabled });
}

export function useCategoryLayout(enabled = true) {
  return useQuery<CategoryLayoutItem[]>({
    queryKey: CATEGORIES_KEY,
    queryFn: listCategoryLayout,
    enabled,
  });
}

export function useAddGameTile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: addGameLayoutItem,
    onSuccess: () => void qc.invalidateQueries({ queryKey: GAMES_KEY }),
  });
}

export function useUpdateGameTile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateGameTileInput }) =>
      updateGameLayoutItem(id, input),
    onSuccess: () => void qc.invalidateQueries({ queryKey: GAMES_KEY }),
  });
}

export function useDeleteGameTile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteGameLayoutItem(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: GAMES_KEY }),
  });
}

export function useReorderGameTiles() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (orderedIds: string[]) => reorderGameLayoutItems(orderedIds),
    onSuccess: () => void qc.invalidateQueries({ queryKey: GAMES_KEY }),
  });
}

export function useAddCategoryTile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: addCategoryLayoutItem,
    onSuccess: () => void qc.invalidateQueries({ queryKey: CATEGORIES_KEY }),
  });
}

export function useUpdateCategoryTile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateCategoryTileInput }) =>
      updateCategoryLayoutItem(id, input),
    onSuccess: () => void qc.invalidateQueries({ queryKey: CATEGORIES_KEY }),
  });
}

export function useDeleteCategoryTile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteCategoryLayoutItem(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: CATEGORIES_KEY }),
  });
}

export function useReorderCategoryTiles() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (orderedIds: string[]) => reorderCategoryLayoutItems(orderedIds),
    onSuccess: () => void qc.invalidateQueries({ queryKey: CATEGORIES_KEY }),
  });
}
