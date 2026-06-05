import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { Download, MoreHorizontal, Plus, Search, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { DataTable, type DataTableColumn } from "@/components/data-table/DataTable";
import { EmptyState } from "@/components/state/EmptyState";
import { ErrorState } from "@/components/state/ErrorState";
import { GameThumbnail } from "@/components/GameThumbnail";
import { Pagination } from "@/components/Pagination";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { SortableHeader } from "@/components/SortableHeader";

import { CategoryFormDialog } from "./CategoryFormDialog";
import { DeleteCategoryDialog } from "./DeleteCategoryDialog";
import { ImportCategoriesDialog } from "./ImportCategoriesDialog";
import { exportCategoriesJson } from "./importExport";
import { useCategories, useBulkDeleteCategories, useCategoryOptions } from "./hooks";
import { useCategoriesFilters } from "./useCategoriesFilters";
import type { Category } from "./types";
import { TaxonomyBulkBar, type BulkSelectionItem } from "../taxonomy/TaxonomyBulkBar";
import { Checkbox } from "@/components/ui/checkbox";

const SEARCH_DEBOUNCE_MS = 300;

export function CategoriesPage() {
  const filters = useCategoriesFilters();
  const [searchInput, setSearchInput] = useState(filters.params.search ?? "");
  const [selectedMap, setSelectedMap] = useState<Map<string, BulkSelectionItem>>(new Map());
  const bulkDeleteM = useBulkDeleteCategories();
  const allCategoriesQ = useCategoryOptions();
  const toggleSelected = useCallback((item: BulkSelectionItem) => {
    setSelectedMap((prev) => { const n = new Map(prev); if (n.has(item.id)) n.delete(item.id); else n.set(item.id, item); return n; });
  }, []);
  const clearSelection = useCallback(() => setSelectedMap(new Map()), []);
  const lastApplied = useRef(filters.params.search ?? "");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const allCategories = allCategoriesQ.data ?? [];

  useEffect(() => {
    const next = filters.params.search ?? "";
    if (next !== lastApplied.current) {
      setSearchInput(next);
      lastApplied.current = next;
    }
  }, [filters.params.search]);

  useEffect(() => {
    const id = setTimeout(() => {
      const trimmed = searchInput.trim();
      if (trimmed === (lastApplied.current ?? "")) return;
      lastApplied.current = trimmed;
      filters.set({ search: trimmed || undefined });
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(id);
  }, [searchInput]);

  const query = useCategories(filters.params);
  const rows = query.data?.data ?? [];
  const total = query.data?.total ?? 0;

  const allSelected = rows.length > 0 && rows.every((r) => selectedMap.has(r.id));
  const someSelected = !allSelected && rows.some((r) => selectedMap.has(r.id));
  const headerChecked = allSelected ? true : someSelected ? ("indeterminate" as const) : false;

  const columns = useMemo<DataTableColumn<Category>[]>(
    () => [
      {
        key: "select",
        header: (
          <Checkbox
            checked={headerChecked}
            onCheckedChange={(v: boolean) => {
              setSelectedMap((prev) => {
                const n = new Map(prev);
                if (v) rows.forEach((r) => n.set(r.id, { id: r.id, name: r.name, slug: r.slug, gamesCount: r.gamesCount }));
                else rows.forEach((r) => n.delete(r.id));
                return n;
              });
            }}
            aria-label="Select all visible"
          />
        ),
        headerClassName: "w-10 px-3",
        className: "w-10 px-3",
        cell: (row) => (
          <span onClick={(e) => e.stopPropagation()}>
            <Checkbox
              checked={selectedMap.has(row.id)}
              onCheckedChange={() => toggleSelected({ id: row.id, name: row.name, slug: row.slug, gamesCount: row.gamesCount })}
              aria-label={`Select ${row.name}`}
            />
          </span>
        ),
      },
      {
        key: "thumbnail",
        header: "",
        headerClassName: "w-12",
        className: "w-12",
        cell: (row) => <GameThumbnail src={row.thumbnailUrl} title={row.name} size="sm" />,
      },
      {
        key: "name",
        header: (
          <SortableHeader
            label="Name"
            sortKey="name"
            active={filters.params.sort}
            order={filters.params.order}
            onToggle={filters.toggleSort}
          />
        ),
        cell: (row) => <span className="font-medium text-foreground">{row.name}</span>,
      },
      {
        key: "slug",
        header: "Slug",
        cell: (row) => (
          <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
            {row.slug}
          </code>
        ),
      },
      {
        key: "games",
        header: (
          <SortableHeader
            label="Games"
            sortKey="games_count"
            active={filters.params.sort}
            order={filters.params.order}
            onToggle={(k) => filters.toggleSort(k as import("./useCategoriesFilters").CategoriesSortKey)}
            align="right"
          />
        ),
        headerClassName: "w-36 text-right",
        className: "w-36 tabular-nums text-right text-muted-foreground",
        cell: (row) => row.gamesCount,
      },
      {
        key: "updatedAt",
        header: (
          <SortableHeader
            label="Updated"
            sortKey="updated_at"
            active={filters.params.sort}
            order={filters.params.order}
            onToggle={filters.toggleSort}
            align="right"
          />
        ),
        headerClassName: "w-40 text-right",
        className: "w-40 text-right text-muted-foreground",
        cell: (row) => relative(row.updatedAt),
      },
      {
        key: "createdAt",
        header: (
          <SortableHeader
            label="Created"
            sortKey="created_at"
            active={filters.params.sort}
            order={filters.params.order}
            onToggle={filters.toggleSort}
            align="right"
          />
        ),
        headerClassName: "w-40 text-right",
        className: "w-40 text-right text-muted-foreground",
        cell: (row) => relative(row.createdAt),
      },
      {
        key: "actions",
        header: <span className="sr-only">Actions</span>,
        headerClassName: "w-16",
        className: "w-16 text-right",
        cell: (row) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={`Actions for ${row.name}`}>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onSelect={() => {
                  setEditing(row);
                  setFormOpen(true);
                }}
              >
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onSelect={() => setDeleting(row)}
              >
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [filters.params.sort, filters.params.order, filters.toggleSort, headerChecked, selectedMap, toggleSelected, rows],
  );

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const handleFormOpenChange = (open: boolean) => {
    setFormOpen(open);
    if (!open) setEditing(null);
  };

  const handleDeleteOpenChange = (open: boolean) => {
    if (!open) setDeleting(null);
  };

  useEffect(() => {
    if (!query.isLoading && !query.isFetching && rows.length === 0 && total === 0 && filters.params.page > 1) {
      filters.set({ page: 1 });
    }
  }, [rows.length, total, query.isLoading, query.isFetching, filters.params.page]);

  const showInitialLoading = query.isLoading;
  const showError = query.isError;
  const showResults = !showError && (showInitialLoading || rows.length > 0);
  const showEmpty = !showError && !showInitialLoading && rows.length === 0;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Categories</h1>
          <p className="text-sm text-muted-foreground">
            Top-level groupings used to browse games.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            disabled={allCategories.length === 0}
            onClick={() => exportCategoriesJson(allCategories)}
          >
            <Download className="h-4 w-4" />
            Export
          </Button>
          <Button variant="outline" onClick={() => setImportOpen(true)}>
            <Upload className="h-4 w-4" />
            Import
          </Button>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New category
          </Button>
        </div>
      </div>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search by name or slug…"
          className="pl-9"
        />
      </div>

      <TaxonomyBulkBar
        type="category"
        selectedItems={Array.from(selectedMap.values())}
        onClearSelection={clearSelection}
        onBulkDelete={(ids) => bulkDeleteM.mutateAsync(ids)}
        isDeletePending={bulkDeleteM.isPending}
      />

      {showError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : showResults ? (
        <>
          {showInitialLoading ? (
            <CategoriesTableSkeleton />
          ) : (
            <DataTable rows={rows} columns={columns} getRowKey={(row) => row.id} />
          )}
          <Pagination
            total={total}
            page={filters.params.page}
            limit={filters.params.limit}
            onPageChange={(page) => filters.set({ page })}
            onPageSizeChange={(limit) => filters.set({ limit, page: 1 })}
          />
        </>
      ) : showEmpty ? (
        filters.params.search ? (
          <EmptyState
            title="No matches"
            description={`No categories match "${filters.params.search}". Try a different search.`}
          />
        ) : (
          <EmptyState
            title="No categories yet"
            description="Create your first category to start organizing games."
            action={
              <Button onClick={openCreate}>
                <Plus className="h-4 w-4" />
                New category
              </Button>
            }
          />
        )
      ) : null}

      {selectedMap.size > 0 && <div className="h-14" />}

      <CategoryFormDialog
        open={formOpen}
        onOpenChange={handleFormOpenChange}
        category={editing}
      />
      <DeleteCategoryDialog
        open={deleting !== null}
        onOpenChange={handleDeleteOpenChange}
        category={deleting}
      />
      <ImportCategoriesDialog open={importOpen} onOpenChange={setImportOpen} />
    </div>
  );
}

function CategoriesTableSkeleton() {
  return (
    <div className="rounded-md border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12" />
            <TableHead>Name</TableHead>
            <TableHead>Slug</TableHead>
            <TableHead className="w-36">Games</TableHead>
            <TableHead className="w-40 text-right">Updated</TableHead>
            <TableHead className="w-40 text-right">Created</TableHead>
            <TableHead className="w-16" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: 8 }).map((_, i) => (
            <TableRow key={i}>
              <TableCell><Skeleton className="h-10 w-10 rounded-md" /></TableCell>
              <TableCell><Skeleton className="h-4 w-36" /></TableCell>
              <TableCell><Skeleton className="h-4 w-28" /></TableCell>
              <TableCell><Skeleton className="h-4 w-10" /></TableCell>
              <TableCell className="text-right"><Skeleton className="ml-auto h-4 w-24" /></TableCell>
              <TableCell className="text-right"><Skeleton className="ml-auto h-4 w-24" /></TableCell>
              <TableCell><Skeleton className="h-6 w-6 rounded" /></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function relative(iso: string): string {
  try {
    return formatDistanceToNow(new Date(iso), { addSuffix: true });
  } catch {
    return "—";
  }
}
