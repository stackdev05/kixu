import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";

import { PAGE_SIZE_OPTIONS } from "@/components/PageSizeSelect";

export const DEFAULT_CATEGORIES_LIMIT = 25;

export type CategoriesSortKey = "name" | "created_at" | "updated_at";
export type SortOrder = "asc" | "desc";

const CAT_SORT_KEYS: readonly CategoriesSortKey[] = ["name", "created_at", "updated_at"];
const CAT_SORT_ORDERS: readonly SortOrder[] = ["asc", "desc"];
export const DEFAULT_CATS_SORT: CategoriesSortKey = "name";
export const DEFAULT_CATS_ORDER: SortOrder = "asc";

export interface CategoriesFilterParams {
  search?: string;
  page: number;
  limit: number;
  sort: CategoriesSortKey;
  order: SortOrder;
}

export interface UseCategoriesFiltersResult {
  params: CategoriesFilterParams;
  set: (patch: Partial<CategoriesFilterParams>) => void;
  toggleSort: (key: CategoriesSortKey) => void;
}

export function useCategoriesFilters(): UseCategoriesFiltersResult {
  const [searchParams, setSearchParams] = useSearchParams();

  const params: CategoriesFilterParams = useMemo(
    () => ({
      search: searchParams.get("search") || undefined,
      page: parsePositiveInt(searchParams.get("page"), 1),
      limit: parseAllowedInt(searchParams.get("limit"), DEFAULT_CATEGORIES_LIMIT, PAGE_SIZE_OPTIONS),
      sort: parseEnum<CategoriesSortKey>(searchParams.get("sort"), CAT_SORT_KEYS) ?? DEFAULT_CATS_SORT,
      order: parseEnum<SortOrder>(searchParams.get("order"), CAT_SORT_ORDERS) ?? DEFAULT_CATS_ORDER,
    }),
    [searchParams],
  );

  const set = useCallback(
    (patch: Partial<CategoriesFilterParams>) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);

          if ("search" in patch) {
            if (patch.search) next.set("search", patch.search);
            else next.delete("search");
            next.delete("page");
          }

          if ("limit" in patch && patch.limit !== undefined) {
            if (patch.limit === DEFAULT_CATEGORIES_LIMIT) next.delete("limit");
            else next.set("limit", String(patch.limit));
            next.delete("page");
          }

          if ("sort" in patch && patch.sort !== undefined) {
            if (patch.sort === DEFAULT_CATS_SORT) next.delete("sort");
            else next.set("sort", patch.sort);
            next.delete("page");
          }

          if ("order" in patch && patch.order !== undefined) {
            if (patch.order === DEFAULT_CATS_ORDER) next.delete("order");
            else next.set("order", patch.order);
            next.delete("page");
          }

          if ("page" in patch && patch.page !== undefined) {
            if (patch.page === 1) next.delete("page");
            else next.set("page", String(patch.page));
          }

          return next;
        },
        {
          replace: !(
            "page" in patch &&
            !("search" in patch) &&
            !("limit" in patch) &&
            !("sort" in patch) &&
            !("order" in patch)
          ),
        },
      );
    },
    [setSearchParams],
  );

  const toggleSort = useCallback(
    (key: CategoriesSortKey) => {
      if (params.sort === key) {
        set({ order: params.order === "asc" ? "desc" : "asc" });
      } else {
        set({ sort: key, order: "desc" });
      }
    },
    [params.sort, params.order, set],
  );

  return { params, set, toggleSort };
}

function parsePositiveInt(value: string | null, fallback: number): number {
  if (!value) return fallback;
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) && n >= 1 ? n : fallback;
}

function parseAllowedInt(value: string | null, fallback: number, allowed: readonly number[]): number {
  const n = parsePositiveInt(value, fallback);
  return (allowed as number[]).includes(n) ? n : fallback;
}

function parseEnum<T extends string>(value: string | null, allowed: readonly T[]): T | undefined {
  return value && (allowed as readonly string[]).includes(value) ? (value as T) : undefined;
}
