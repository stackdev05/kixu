import { useEffect, useState } from "react";
import { Pencil, Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Pagination } from "@/components/Pagination";
import { EmptyState } from "@/components/state/EmptyState";
import { ErrorState } from "@/components/state/ErrorState";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

import { useMappings } from "../hooks";
import { useDebouncedValue } from "../useDebouncedValue";
import type { ListMappingsParams } from "../api";
import type { MappingRow } from "../types";
import type { ExplorerSelection } from "./CategoriesPane";

const DEFAULT_LIMIT = 50;

interface Props {
  selection: ExplorerSelection;
  isRunning: boolean;
  onTagClick: (row: MappingRow) => void;
}

export function TagsPane({ selection, isRunning, onTagClick }: Props) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(DEFAULT_LIMIT);
  const debounced = useDebouncedValue(search).trim();

  // Reset to the first page whenever the selection or the search term changes.
  const selectionKey = selection.type === "category" ? `category:${selection.id}` : selection.type;
  useEffect(() => setPage(1), [selectionKey, debounced]);

  const params: ListMappingsParams = {
    search: debounced || undefined,
    page,
    limit,
    ...(selection.type === "category" ? { categoryId: selection.id } : {}),
    ...(selection.type === "null" ? { nullOnly: true } : {}),
  };

  const query = useMappings(params, isRunning);
  const rows = query.data?.data ?? [];
  const total = query.data?.total ?? 0;

  const showCategory = selection.type === "all";

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b p-3">
        <h3 className="text-sm font-semibold">{headerTitle(selection)}</h3>
        <span className="text-xs text-muted-foreground tabular-nums">{formatNumber(total)} tags</span>
      </div>
      <div className="border-b p-2">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter tags…"
            className="pl-8"
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {query.isError ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        ) : query.isLoading ? (
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 12 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-40" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            title={debounced ? "No matches" : "No tags here"}
            description={debounced ? "No tags match your search." : "No tags in this selection yet."}
          />
        ) : (
          <div className="flex flex-wrap gap-2">
            {rows.map((row) => (
              <TagChip key={row.tagId} row={row} showCategory={showCategory} onClick={() => onTagClick(row)} />
            ))}
          </div>
        )}
      </div>

      <div className="border-t p-3">
        <Pagination
          total={total}
          page={page}
          limit={limit}
          onPageChange={setPage}
          onPageSizeChange={(l) => {
            setLimit(l);
            setPage(1);
          }}
        />
      </div>
    </div>
  );
}

export function TagChip({
  row,
  showCategory,
  onClick,
}: {
  row: MappingRow;
  showCategory?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 rounded-md border bg-card px-2.5 py-1.5 text-left text-sm transition-colors hover:border-primary hover:bg-accent/50",
      )}
    >
      <span className="min-w-0">
        <span className="flex items-center gap-1.5">
          <span className="truncate font-medium">{row.tagName}</span>
          {row.isManualOverride && (
            <Pencil className="h-3 w-3 shrink-0 text-amber-600 dark:text-amber-400" aria-label="Manually set" />
          )}
        </span>
        <span className="block truncate text-xs text-muted-foreground">{row.tagSlug}</span>
      </span>
      {showCategory && (
        <Badge variant="outline" className="shrink-0">
          {row.categorySlug ?? "null"}
        </Badge>
      )}
    </button>
  );
}

function headerTitle(selection: ExplorerSelection): string {
  switch (selection.type) {
    case "all":
      return "All mappings";
    case "category":
      return selection.name;
    case "null":
      return "Tags without a category";
  }
}
