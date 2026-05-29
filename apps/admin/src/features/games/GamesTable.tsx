import { formatDistanceToNow } from "date-fns";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

import { Badge } from "@/components/ui/badge";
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
import { cn } from "@/lib/utils";

import {
  PROVIDER_LABEL,
  STATUS_LABEL,
  type GameListItem,
  type GameProvider,
  type GameSortKey,
  type GameStatus,
} from "./types";
import type { UseGamesFiltersResult } from "./useGamesFilters";

const STATUS_VARIANT: Record<GameStatus, "default" | "secondary" | "destructive"> = {
  draft: "secondary",
  published: "default",
  rejected: "destructive",
};

interface Props {
  rows: GameListItem[];
  isLoading: boolean;
  isFetching: boolean;
  filters: UseGamesFiltersResult;
  onRowClick: (game: GameListItem) => void;
}

const numberFmt = new Intl.NumberFormat("en-US");

interface SortableHeaderProps {
  label: string;
  sortKey: GameSortKey;
  active: GameSortKey;
  order: "asc" | "desc";
  onToggle: (key: GameSortKey) => void;
  align?: "left" | "right";
}

function SortableHeader({
  label,
  sortKey,
  active,
  order,
  onToggle,
  align = "left",
}: SortableHeaderProps) {
  const isActive = active === sortKey;
  const Icon = isActive ? (order === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;
  return (
    <button
      type="button"
      onClick={() => onToggle(sortKey)}
      className={cn(
        "inline-flex items-center gap-1 text-xs font-medium uppercase tracking-wide text-muted-foreground hover:text-foreground",
        isActive && "text-foreground",
        align === "right" && "ml-auto",
      )}
    >
      {label}
      <Icon className="h-3 w-3" />
    </button>
  );
}

export function GamesTable({ rows, isLoading, isFetching, filters, onRowClick }: Props) {
  const { params, toggleSort } = filters;

  return (
    <div className={cn("rounded-md border bg-card", isFetching && "opacity-80 transition")}>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-16"></TableHead>
            <TableHead>Title</TableHead>
            <TableHead className="w-24">Status</TableHead>
            <TableHead className="w-36">Provider</TableHead>
            <TableHead>Categories</TableHead>
            <TableHead className="w-28 text-right">
              <SortableHeader
                label="Plays"
                sortKey="play_count"
                active={params.sort}
                order={params.order}
                onToggle={toggleSort}
                align="right"
              />
            </TableHead>
            <TableHead className="w-28 text-right">
              <SortableHeader
                label="Quality"
                sortKey="quality_score"
                active={params.sort}
                order={params.order}
                onToggle={toggleSort}
                align="right"
              />
            </TableHead>
            <TableHead className="w-36 text-right">
              <SortableHeader
                label="Updated"
                sortKey="updated_at"
                active={params.sort}
                order={params.order}
                onToggle={toggleSort}
                align="right"
              />
            </TableHead>
            <TableHead className="w-36 text-right">
              <SortableHeader
                label="Created"
                sortKey="created_at"
                active={params.sort}
                order={params.order}
                onToggle={toggleSort}
                align="right"
              />
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading
            ? Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
            : rows.map((row) => (
                <TableRow
                  key={row.id}
                  className="cursor-pointer"
                  onClick={() => onRowClick(row)}
                >
                  <TableCell>
                    <GameThumbnail src={row.thumbnailUrl} title={row.title} size="sm" />
                  </TableCell>
                  <TableCell>
                    <div className="font-medium text-foreground">{row.title}</div>
                    <code className="text-xs text-muted-foreground">{row.slug}</code>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={row.status} />
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-normal">
                      {providerLabel(row.provider)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <CategoryPills items={row.categories} />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {numberFmt.format(row.playCount)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-muted-foreground">
                    {row.qualityScore !== null ? row.qualityScore.toFixed(2) : "—"}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    {relative(row.updatedAt)}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    {relative(row.createdAt)}
                  </TableCell>
                </TableRow>
              ))}
        </TableBody>
      </Table>
    </div>
  );
}

function SkeletonRow() {
  return (
    <TableRow>
      <TableCell>
        <Skeleton className="h-10 w-10 rounded-md" />
      </TableCell>
      <TableCell>
        <Skeleton className="mb-2 h-4 w-48" />
        <Skeleton className="h-3 w-24" />
      </TableCell>
      <TableCell>
        <Skeleton className="h-5 w-16" />
      </TableCell>
      <TableCell>
        <Skeleton className="h-5 w-20" />
      </TableCell>
      <TableCell>
        <Skeleton className="h-5 w-32" />
      </TableCell>
      <TableCell className="text-right">
        <Skeleton className="ml-auto h-4 w-12" />
      </TableCell>
      <TableCell className="text-right">
        <Skeleton className="ml-auto h-4 w-12" />
      </TableCell>
      <TableCell className="text-right">
        <Skeleton className="ml-auto h-4 w-20" />
      </TableCell>
      <TableCell className="text-right">
        <Skeleton className="ml-auto h-4 w-20" />
      </TableCell>
    </TableRow>
  );
}

function StatusBadge({ status }: { status: string }) {
  const key = status as GameStatus;
  const variant = STATUS_VARIANT[key] ?? "outline";
  const label = STATUS_LABEL[key] ?? status;
  return <Badge variant={variant}>{label}</Badge>;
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
