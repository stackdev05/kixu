import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";

import { PAGE_SIZE_OPTIONS } from "@/components/PageSizeSelect";
import { parseAllowedInt, parseEnum, parsePositiveInt } from "@/lib/filterParams";

export const DEFAULT_TAGS_LIMIT = 25;

export type TagsSortKey = "name" | "created_at" | "updated_at" | "games_count";
export type SortOrder = "asc" | "desc";

const TAG_SORT_KEYS: readonly TagsSortKey[] = ["name", "created_at", "updated_at", "games_count"];
const TAG_SORT_ORDERS: readonly SortOrder[] = ["asc", "desc"];
export const DEFAULT_TAGS_SORT: TagsSortKey = "name";
export const DEFAULT_TAGS_ORDER: SortOrder = "asc";

export interface TagsFilterParams {
  search?: string;
  page: number;
  limit: number;
  sort: TagsSortKey;
  order: SortOrder;
}

export interface UseTagsFiltersResult {
  params: TagsFilterParams;
  set: (patch: Partial<TagsFilterParams>) => void;
  toggleSort: (key: TagsSortKey) => void;
}

export function useTagsFilters(): UseTagsFiltersResult {
  const [searchParams, setSearchParams] = useSearchParams();

  const params: TagsFilterParams = useMemo(
    () => ({
      search: searchParams.get("search") || undefined,
      page: parsePositiveInt(searchParams.get("page"), 1),
      limit: parseAllowedInt(searchParams.get("limit"), DEFAULT_TAGS_LIMIT, PAGE_SIZE_OPTIONS),
      sort: parseEnum<TagsSortKey>(searchParams.get("sort"), TAG_SORT_KEYS) ?? DEFAULT_TAGS_SORT,
      order: parseEnum<SortOrder>(searchParams.get("order"), TAG_SORT_ORDERS) ?? DEFAULT_TAGS_ORDER,
    }),
    [searchParams],
  );

  const set = useCallback(
    (patch: Partial<TagsFilterParams>) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);

          if ("search" in patch) {
            if (patch.search) next.set("search", patch.search);
            else next.delete("search");
            next.delete("page");
          }

          if ("limit" in patch && patch.limit !== undefined) {
            if (patch.limit === DEFAULT_TAGS_LIMIT) next.delete("limit");
            else next.set("limit", String(patch.limit));
            next.delete("page");
          }

          if ("sort" in patch && patch.sort !== undefined) {
            if (patch.sort === DEFAULT_TAGS_SORT) next.delete("sort");
            else next.set("sort", patch.sort);
            next.delete("page");
          }

          if ("order" in patch && patch.order !== undefined) {
            if (patch.order === DEFAULT_TAGS_ORDER) next.delete("order");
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
    (key: TagsSortKey) => {
      if (params.sort === key) {
        set({ order: params.order === "asc" ? "desc" : "asc" });
      } else {
        set({ sort: key, order: "asc" });
      }
    },
    [params.sort, params.order, set],
  );

  return { params, set, toggleSort };
}

