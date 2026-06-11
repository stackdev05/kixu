import { useEffect, useRef, useState } from "react";
import { Columns3, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { useCategoryOptions, useDeveloperOptions, useTagOptions } from "./hooks";
import {
  GAME_PROVIDERS,
  GAME_STATUSES,
  PROVIDER_LABEL,
  STATUS_LABEL,
  type GameProvider,
  type GameStatus,
} from "./types";
import { COLUMN_DEFS, type ColumnVisibility } from "./columns";
import type { UseGamesFiltersResult } from "./useGamesFilters";

const ALL_VALUE = "__all__";
const SEARCH_DEBOUNCE_MS = 300;

interface Props {
  filters: UseGamesFiltersResult;
  columnVisibility: ColumnVisibility;
}

export function GamesFilterBar({ filters, columnVisibility }: Props) {
  const { params, set, hasActiveFilters, clearFilters } = filters;
  const { visibleColumns, toggleColumn } = columnVisibility;

  const [searchInput, setSearchInput] = useState(params.search ?? "");
  const lastApplied = useRef(params.search ?? "");

  useEffect(() => {
    const next = params.search ?? "";
    if (next !== lastApplied.current) {
      setSearchInput(next);
      lastApplied.current = next;
    }
  }, [params.search]);

  useEffect(() => {
    const id = setTimeout(() => {
      const trimmed = searchInput.trim();
      if (trimmed === (lastApplied.current ?? "")) return;
      lastApplied.current = trimmed;
      set({ search: trimmed || undefined });
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(id);
  }, [searchInput, set]);

  const categories = useCategoryOptions();
  const tags = useTagOptions();
  const developers = useDeveloperOptions();

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search title, slug, or game ID…"
          className="pl-9"
        />
      </div>

      <Select
        value={params.status ?? ALL_VALUE}
        onValueChange={(v) =>
          set({ status: v === ALL_VALUE ? undefined : (v as GameStatus) })
        }
      >
        <SelectTrigger className="w-[140px]">
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_VALUE}>All statuses</SelectItem>
          {GAME_STATUSES.map((s) => (
            <SelectItem key={s} value={s}>
              {STATUS_LABEL[s]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={params.provider ?? ALL_VALUE}
        onValueChange={(v) =>
          set({ provider: v === ALL_VALUE ? undefined : (v as GameProvider) })
        }
      >
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder="Provider" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_VALUE}>All providers</SelectItem>
          {GAME_PROVIDERS.map((p) => (
            <SelectItem key={p} value={p}>
              {PROVIDER_LABEL[p]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={params.categoryId ?? ALL_VALUE}
        onValueChange={(v) => set({ categoryId: v === ALL_VALUE ? undefined : v })}
        disabled={categories.isLoading}
      >
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder="Category" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_VALUE}>All categories</SelectItem>
          {(categories.data ?? []).map((c) => (
            <SelectItem key={c.id} value={c.id}>
              {c.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={params.tagId ?? ALL_VALUE}
        onValueChange={(v) => set({ tagId: v === ALL_VALUE ? undefined : v })}
        disabled={tags.isLoading}
      >
        <SelectTrigger className="w-[160px]">
          <SelectValue placeholder="Tag" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_VALUE}>All tags</SelectItem>
          {(tags.data ?? []).map((t) => (
            <SelectItem key={t.id} value={t.id}>
              {t.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={params.developerId ?? ALL_VALUE}
        onValueChange={(v) => set({ developerId: v === ALL_VALUE ? undefined : v })}
        disabled={developers.isLoading}
      >
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder="Developer" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_VALUE}>All developers</SelectItem>
          {(developers.data ?? []).map((c) => (
            <SelectItem key={c.id} value={c.id}>
              {c.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="h-9 gap-1.5">
            <Columns3 className="h-4 w-4" />
            Columns
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
            Toggle columns
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {COLUMN_DEFS.map((col) => (
            <DropdownMenuCheckboxItem
              key={col.id}
              checked={visibleColumns.has(col.id)}
              onCheckedChange={(checked) => toggleColumn(col.id, checked)}
            >
              {col.label}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {hasActiveFilters && (
        <Button variant="ghost" size="sm" onClick={clearFilters}>
          <X className="h-4 w-4" />
          Clear filters
        </Button>
      )}
    </div>
  );
}
