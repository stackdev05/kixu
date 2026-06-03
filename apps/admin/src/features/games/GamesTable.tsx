import { formatDistanceToNow } from "date-fns";

import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { GameThumbnail } from "@/components/GameThumbnail";
import { SortableHeader } from "@/components/SortableHeader";
import { cn } from "@/lib/utils";

import {
  PROVIDER_LABEL,
  STATUS_LABEL,
  type GameListItem,
  type GameProvider,
  type GameStatus,
} from "./types";
import { COLUMN_DEFS, type ColumnDef, type ColumnVisibility } from "./columns";
import type { UseGamesFiltersResult } from "./useGamesFilters";

const STATUS_VARIANT: Record<GameStatus, "default" | "secondary" | "destructive"> = {
  draft: "secondary",
  published: "default",
  rejected: "destructive",
};

const numberFmt = new Intl.NumberFormat("en-US");

interface Props {
  rows: GameListItem[];
  isLoading: boolean;
  isFetching: boolean;
  filters: UseGamesFiltersResult;
  columnVisibility: ColumnVisibility;
  onRowClick: (game: GameListItem) => void;
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  onToggleAll: (shouldSelect: boolean) => void;
}

export function GamesTable({
  rows,
  isLoading,
  isFetching,
  filters,
  columnVisibility,
  onRowClick,
  selectedIds,
  onToggleSelect,
  onToggleAll,
}: Props) {
  const { params, toggleSort } = filters;
  const { visibleColumns } = columnVisibility;

  const visibleDefs = COLUMN_DEFS.filter((c) => visibleColumns.has(c.id));

  const allSelected = rows.length > 0 && rows.every((r) => selectedIds.has(r.id));
  const someSelected = !allSelected && rows.some((r) => selectedIds.has(r.id));
  const headerChecked = allSelected ? true : someSelected ? ("indeterminate" as const) : false;

  return (
    <div className={cn("rounded-md border bg-card", isFetching && "opacity-80 transition")}>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10 px-3">
              <Checkbox
                checked={headerChecked}
                onCheckedChange={(v: boolean) => onToggleAll(v)}
                aria-label="Select all visible"
              />
            </TableHead>
            <TableHead className="w-14" />
            <TableHead className="min-w-64">Title</TableHead>
            {visibleDefs.map((col) => (
              <TableHead
                key={col.id}
                className={cn(col.width, col.align === "right" && "text-right")}
              >
                {col.sortKey ? (
                  <SortableHeader
                    label={col.label}
                    sortKey={col.sortKey}
                    active={params.sort}
                    order={params.order}
                    onToggle={toggleSort}
                    align={col.align}
                  />
                ) : (
                  col.label
                )}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading
            ? Array.from({ length: 5 }).map((_, i) => (
                <SkeletonRow key={i} colCount={visibleDefs.length} />
              ))
            : rows.map((row) => (
                <TableRow
                  key={row.id}
                  className="cursor-pointer"
                  onClick={() => onRowClick(row)}
                >
                  <TableCell className="px-3" onClick={(e) => e.stopPropagation()}>
                    <Checkbox
                      checked={selectedIds.has(row.id)}
                      onCheckedChange={() => onToggleSelect(row.id)}
                      aria-label={"Select " + row.title}
                    />
                  </TableCell>
                  <TableCell>
                    <GameThumbnail src={row.thumbnailUrl} title={row.title} size="sm" />
                  </TableCell>
                  <TableCell>
                    <div className="font-medium text-foreground">{row.title}</div>
                    <code className="text-xs text-muted-foreground">{row.slug}</code>
                  </TableCell>
                  {visibleDefs.map((col) => (
                    <TableCell
                      key={col.id}
                      className={col.align === "right" ? "text-right" : undefined}
                    >
                      <CellValue col={col} row={row} />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
        </TableBody>
      </Table>
    </div>
  );
}

function CellValue({ col, row }: { col: ColumnDef; row: GameListItem }) {
  switch (col.id) {
    case "status":
      return <StatusBadge status={row.status} />;

    case "provider":
      return (
        <Badge variant="outline" className="font-normal">
          {providerLabel(row.provider)}
        </Badge>
      );

    case "providerGameId":
      return row.providerGameId ? (
        <code className="text-xs text-muted-foreground">{row.providerGameId}</code>
      ) : (
        <span className="text-muted-foreground">—</span>
      );

    case "company":
      return row.company ? (
        <span>{row.company.name}</span>
      ) : (
        <span className="text-muted-foreground">—</span>
      );

    case "dimension":
      return (
        <span className="tabular-nums text-muted-foreground">
          {row.width && row.height ? `${row.width} × ${row.height}` : "—"}
        </span>
      );

    case "reviewedAt":
      return (
        <span className="text-muted-foreground">
          {row.reviewedAt ? relative(row.reviewedAt) : "—"}
        </span>
      );

    case "updatedAt":
      return <span className="text-muted-foreground">{relative(row.updatedAt)}</span>;

    case "createdAt":
      return <span className="text-muted-foreground">{relative(row.createdAt)}</span>;

    case "categories":
      return <CategoryPills items={row.categories} />;

    case "tags":
      return (
        <div className="flex flex-wrap gap-1">
          {row.tags.length === 0 ? (
            <span className="text-xs text-muted-foreground">—</span>
          ) : (
            row.tags.slice(0, 3).map((t) => (
              <Badge key={t.id} variant="outline" className="font-normal">
                {t.name}
              </Badge>
            ))
          )}
          {row.tags.length > 3 && (
            <Badge variant="outline" className="font-normal">
              +{row.tags.length - 3}
            </Badge>
          )}
        </div>
      );

    case "plays":
      return <span className="tabular-nums">{numberFmt.format(row.playCount)}</span>;
  }
}


function SkeletonRow({ colCount }: { colCount: number }) {
  return (
    <TableRow>
      <TableCell><Skeleton className="h-4 w-4 rounded" /></TableCell>
      <TableCell>
        <Skeleton className="h-10 w-10 rounded-md" />
      </TableCell>
      <TableCell>
        <Skeleton className="mb-2 h-4 w-48" />
        <Skeleton className="h-3 w-24" />
      </TableCell>
      {Array.from({ length: colCount }).map((_, i) => (
        <TableCell key={i}>
          <Skeleton className="h-4 w-20" />
        </TableCell>
      ))}
    </TableRow>
  );
}

function StatusBadge({ status }: { status: string }) {
  const key = status as GameStatus;
  return (
    <Badge variant={STATUS_VARIANT[key] ?? "outline"}>
      {STATUS_LABEL[key] ?? status}
    </Badge>
  );
}

function providerLabel(provider: string): string {
  return PROVIDER_LABEL[provider as GameProvider] ?? provider;
}

function CategoryPills({ items }: { items: GameListItem["categories"] }) {
  if (items.length === 0) {
    return <span className="text-xs text-muted-foreground">—</span>;
  }
  const visible = items.slice(0, 3);
  const extra = items.length - visible.length;
  return (
    <div className="flex flex-wrap items-center gap-1">
      {visible.map((c) => (
        <Badge key={c.id} variant="secondary" className="font-normal">
          {c.name}
        </Badge>
      ))}
      {extra > 0 && (
        <Badge variant="outline" className="font-normal">
          +{extra}
        </Badge>
      )}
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
