import { Sprout } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Pagination } from "@/components/Pagination";
import { EmptyState } from "@/components/state/EmptyState";
import { ErrorState } from "@/components/state/ErrorState";
import { formatDuration, relative } from "@/lib/format";

import { useRuns } from "../hooks";
import { PROVIDER_CLASS, PROVIDER_LABEL, STATUS_LABEL, STATUS_VARIANT } from "../types";
import type { IngestFilterParams } from "../useIngestFilters";

const numberFmt = new Intl.NumberFormat("en-US");

interface Props {
  filters: IngestFilterParams;
  hasActiveFilters: boolean;
  onSetFilters: (patch: Partial<IngestFilterParams>) => void;
  onNewRun: () => void;
  onRowClick: (id: string) => void;
}

export function RunHistoryTable({ filters, hasActiveFilters, onSetFilters, onNewRun, onRowClick }: Props) {
  const query = useRuns(filters);
  const rows = query.data?.data ?? [];
  const total = query.data?.total ?? 0;

  if (query.isError) {
    return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  }

  if (query.isLoading) {
    return (
      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <RunTableHeader />
          </TableHeader>
          <TableBody>
            {Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)}
          </TableBody>
        </Table>
      </div>
    );
  }

  if (rows.length === 0) {
    return hasActiveFilters ? (
      <EmptyState
        title="No matches"
        description="No runs match these filters."
        action={
          <Button variant="outline" onClick={() => onSetFilters({ provider: undefined, status: undefined, page: 1 })}>
            Clear filters
          </Button>
        }
      />
    ) : (
      <EmptyState
        icon={<Sprout className="h-8 w-8" />}
        title="No ingest runs yet"
        description="Start a new run to pull games from a provider."
        action={
          <Button onClick={onNewRun}>
            New ingest run
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <RunTableHeader />
          </TableHeader>
          <TableBody>
            {rows.map((run) => (
              <TableRow
                key={run.id}
                className="cursor-pointer"
                onClick={() => onRowClick(run.id)}
              >
                <TableCell>
                  <Badge variant="outline" className={PROVIDER_CLASS[run.provider]}>
                    {PROVIDER_LABEL[run.provider]}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge variant={STATUS_VARIANT[run.status]}>
                    {run.status === "running" ? (
                      <span className="flex items-center gap-1.5">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
                        {STATUS_LABEL[run.status]}
                      </span>
                    ) : (
                      STATUS_LABEL[run.status]
                    )}
                  </Badge>
                </TableCell>
                <TableCell>
                  <ProgressBar status={run.status} progress={run.progress} />
                </TableCell>
                <TableCell
                  className="text-muted-foreground"
                  title={new Date(run.startedAt).toLocaleString()}
                >
                  {relative(run.startedAt)}
                </TableCell>
                <TableCell className="tabular-nums text-muted-foreground">
                  {run.finishedAt ? formatDuration(run.durationMs) : (
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-muted-foreground" />
                      ongoing
                    </span>
                  )}
                </TableCell>
                <TableCell className="text-right tabular-nums">{numberFmt.format(run.gamesInserted)}</TableCell>
                <TableCell className="text-right tabular-nums">{numberFmt.format(run.gamesUpdated)}</TableCell>
                <TableCell className={run.gamesSkipped > 0 ? "text-right tabular-nums text-amber-600 dark:text-amber-400" : "text-right tabular-nums text-muted-foreground"}>
                  {numberFmt.format(run.gamesSkipped)}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {run.triggeredBy ?? "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Pagination
        total={total}
        page={filters.page}
        limit={filters.limit}
        onPageChange={(page) => onSetFilters({ page })}
        onPageSizeChange={(limit) => onSetFilters({ limit, page: 1 })}
      />
    </div>
  );
}

function RunTableHeader() {
  return (
    <TableRow>
      <TableHead className="w-40">Provider</TableHead>
      <TableHead className="w-28">Status</TableHead>
      <TableHead >Progress</TableHead>
      <TableHead className="w-36">Started</TableHead>
      <TableHead className="w-28">Duration</TableHead>
      <TableHead className="w-24 text-right">Inserted</TableHead>
      <TableHead className="w-24 text-right">Updated</TableHead>
      <TableHead className="w-24 text-right">Skipped</TableHead>
      <TableHead className="w-40">Triggered by</TableHead> 
    </TableRow>
  );
}

function SkeletonRow() {
  return (
    <TableRow>
      {/* Provider badge */}
      <TableCell><Skeleton className="h-5 w-28 rounded-full" /></TableCell>
      {/* Status badge */}
      <TableCell><Skeleton className="h-5 w-20 rounded-full" /></TableCell>
      {/* Progress bar */}
      <TableCell>
        <div className="flex items-center gap-2">
          <Skeleton className="h-1.5 w-24 rounded-full" />
          <Skeleton className="h-3 w-6" />
        </div>
      </TableCell>
      {/* Started */}
      <TableCell><Skeleton className="h-4 w-28" /></TableCell>
      {/* Duration */}
      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
      {/* Inserted / Updated / Skipped */}
      <TableCell className="text-right"><Skeleton className="ml-auto h-4 w-10" /></TableCell>
      <TableCell className="text-right"><Skeleton className="ml-auto h-4 w-10" /></TableCell>
      <TableCell className="text-right"><Skeleton className="ml-auto h-4 w-10" /></TableCell>
      {/* Triggered by */}
      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
    </TableRow>
  );
}

function ProgressBar({ status, progress }: { status: string; progress: number }) {
  const pct = status === "success" || status === "partial" ? 100 : Math.min(100, Math.max(0, progress));
  const show = status === "running" || status === "failed" || status === "success" || status === "partial";
  if (!show || (pct === 0 && status !== "running")) return <span className="text-muted-foreground">—</span>;

  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted">
        <div
          className={
            status === "running"
              ? "h-full rounded-full bg-blue-500 transition-all duration-500"
              : status === "failed"
                ? "h-full rounded-full bg-destructive"
                : "h-full rounded-full bg-green-500"
          }
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="tabular-nums text-xs text-muted-foreground">{pct}%</span>
    </div>
  );
}
