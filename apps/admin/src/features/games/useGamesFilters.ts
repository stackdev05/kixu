import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";

import {
  GAME_PROVIDERS,
  GAME_STATUSES,
  type GameProvider,
  type GameSortKey,
  type GameStatus,
  type ListGamesParams,
  type SortOrder,
} from "./types";

const SORT_KEYS: GameSortKey[] = [
  "created_at",
  "updated_at",
  "play_count",
];
const SORT_ORDERS: SortOrder[] = ["asc", "desc"];
const DEFAULT_SORT: GameSortKey = "updated_at";
const DEFAULT_ORDER: SortOrder = "desc";
const DEFAULT_LIMIT = 25;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function parseEnum<T extends string>(value: string | null, allowed: T[]): T | undefined {
  return value && (allowed as string[]).includes(value) ? (value as T) : undefined;
}

function parseInt1(value: string | null, fallback: number, min = 1, max?: number): number {
  if (!value) return fallback;
  const n = Number.parseInt(value, 10);
  if (!Number.isFinite(n) || n < min) return fallback;
  if (max !== undefined && n > max) return max;
  return n;
}

function parseUuid(value: string | null): string | undefined {
  return value && UUID_RE.test(value) ? value : undefined;
}

export interface UseGamesFiltersResult {
  params: ListGamesParams;
  hasActiveFilters: boolean;
  set: (patch: Partial<ListGamesParams>) => void;
  clearFilters: () => void;
  toggleSort: (key: GameSortKey) => void;
}

export function useGamesFilters(): UseGamesFiltersResult {
  const [searchParams, setSearchParams] = useSearchParams();

  const params: ListGamesParams = useMemo(() => {
    return {
      search: searchParams.get("search") || undefined,
      status: parseEnum<GameStatus>(searchParams.get("status"), GAME_STATUSES),
      provider: parseEnum<GameProvider>(searchParams.get("provider"), GAME_PROVIDERS),
      categoryId: parseUuid(searchParams.get("categoryId")),
      tagId: parseUuid(searchParams.get("tagId")),
      developerId: parseUuid(searchParams.get("developerId")),
      sort: parseEnum<GameSortKey>(searchParams.get("sort"), SORT_KEYS) ?? DEFAULT_SORT,
      order: parseEnum<SortOrder>(searchParams.get("order"), SORT_ORDERS) ?? DEFAULT_ORDER,
      page: parseInt1(searchParams.get("page"), 1),
      limit: parseInt1(searchParams.get("limit"), DEFAULT_LIMIT, 1, 100),
    };
  }, [searchParams]);

  const hasActiveFilters = useMemo(
    () =>
      Boolean(
        params.search ||
          params.status ||
          params.provider ||
          params.categoryId ||
          params.tagId ||
          params.developerId,
      ),
    [params],
  );

  const set = useCallback(
    (patch: Partial<ListGamesParams>) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          const apply = (key: string, value: unknown, isDefault: boolean) => {
            if (value === undefined || value === null || value === "" || isDefault) {
              next.delete(key);
            } else {
              next.set(key, String(value));
            }
          };

          if ("search" in patch) apply("search", patch.search, !patch.search);
          if ("status" in patch) apply("status", patch.status, !patch.status);
          if ("provider" in patch) apply("provider", patch.provider, !patch.provider);
          if ("categoryId" in patch) apply("categoryId", patch.categoryId, !patch.categoryId);
          if ("tagId" in patch) apply("tagId", patch.tagId, !patch.tagId);
          if ("developerId" in patch) apply("developerId", patch.developerId, !patch.developerId);
          if ("sort" in patch && patch.sort) {
            apply("sort", patch.sort, patch.sort === DEFAULT_SORT);
          }
          if ("order" in patch && patch.order) {
            apply("order", patch.order, patch.order === DEFAULT_ORDER);
          }
          if ("page" in patch && patch.page !== undefined) {
            apply("page", patch.page, patch.page === 1);
          }
          if ("limit" in patch && patch.limit !== undefined) {
            apply("limit", patch.limit, patch.limit === DEFAULT_LIMIT);
          }

          const filterChanged =
            "search" in patch ||
            "status" in patch ||
            "provider" in patch ||
            "categoryId" in patch ||
            "tagId" in patch ||
            "developerId" in patch;
          if (filterChanged && !("page" in patch)) {
            next.delete("page");
          }

          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const clearFilters = useCallback(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const key of ["search", "status", "provider", "categoryId", "tagId", "developerId", "page"]) {
          next.delete(key);
        }
        return next;
      },
      { replace: true },
    );
  }, [setSearchParams]);

  const toggleSort = useCallback(
    (key: GameSortKey) => {
      if (params.sort === key) {
        set({ order: params.order === "asc" ? "desc" : "asc" });
      } else {
        set({ sort: key, order: "desc" });
      }
    },
    [params.sort, params.order, set],
  );

  return { params, hasActiveFilters, set, clearFilters, toggleSort };
}
