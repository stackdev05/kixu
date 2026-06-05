import type { ReactNode } from "react";
import { format } from "date-fns";
import { History, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/state/EmptyState";
import { ErrorState } from "@/components/state/ErrorState";
import { Pagination } from "@/components/Pagination";
import { formatDuration, formatNumber, relative } from "@/lib/format";

import { useClassificationRun, useClassificationRuns } from "../hooks";
import { useClassificationRunFilters } from "../useClassificationRunFilters";
import {
  isGenerateKind,
  RUN_KIND_LABEL,
  RUN_KINDS,
  RUN_STATUS_LABEL,
  RUN_STATUS_VARIANT,
  RUN_STATUSES,
  type ClassificationRun,
} from "../types";

const ALL = "__all__";

interface Props {
  selectedRunId: string | null;
  onSelectRun: (id: string | null) => void;
}

export function RunHistoryPanel({ selectedRunId, onSelectRun }: Props) {
  const { params, set } = useClassificationRunFilters();
  const query = useClassificationRuns(params);
  const rows = query.data?.data ?? [];
  const total = query.data?.total ?? 0;
  const hasActiveFilters = Boolean(params.kind || params.status);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={params.kind ?? ALL}
          onValueChange={(v) => set({ kind: v === ALL ? undefined : (v as typeof params.kind) })}
        >
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="All kinds" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All kinds</SelectItem>
            {RUN_KINDS.map((k) => (
              <SelectItem key={k} value={k}>
                {RUN_KIND_LABEL[k]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={params.status ?? ALL}
          onValueChange={(v) => set({ status: v === ALL ? undefined : (v as typeof params.status) })}
        >
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All statuses</SelectItem>
            {RUN_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {RUN_STATUS_LABEL[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={() => set({ kind: undefined, status: undefined })}>
            <X className="h-4 w-4" />
            Clear filters
          </Button>
        )}
      </div>

      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : query.isLoading ? (
        <TableShell>
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonRow key={i} />
          ))}
        </TableShell>
      ) : rows.length === 0 ? (
        hasActiveFilters ? (
          <EmptyState
            title="No matches"
            description="No runs match these filters."
            action={
              <Button variant="outline" onClick={() => set({ kind: undefined, status: undefined, page: 1 })}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={<History className="h-8 w-8" />}
            title="No classification runs yet"
            description="Generate mappings or calculate games to see run history here."
          />
        )
      ) : (
        <>
          <TableShell>
            {rows.map((run) => (
              <TableRow key={run.id} className="cursor-pointer" onClick={() => onSelectRun(run.id)}>
                <TableCell className="font-medium">{RUN_KIND_LABEL[run.kind]}</TableCell>
                <TableCell>
                  <StatusBadge run={run} />
                </TableCell>
                <TableCell className="text-muted-foreground">{run.triggeredBy ?? "—"}</TableCell>
                <TableCell className="text-muted-foreground" title={new Date(run.startedAt).toLocaleString()}>
                  {relative(run.startedAt)}
                </TableCell>
                <TableCell className="tabular-nums text-muted-foreground">
                  {run.finishedAt ? formatDuration(run.durationMs) : "ongoing"}
                </TableCell>
                <TableCell className="text-muted-foreground">{countsSummary(run)}</TableCell>
              </TableRow>
            ))}
          </TableShell>
          <Pagination
            total={total}
            page={params.page}
            limit={params.limit}
            onPageChange={(page) => set({ page })}
            onPageSizeChange={(limit) => set({ limit, page: 1 })}
          />
        </>
      )}

      <RunDetailDrawer runId={selectedRunId} onOpenChange={(open) => !open && onSelectRun(null)} />
    </div>
  );
}

function TableShell({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-md border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-48">Kind</TableHead>
            <TableHead className="w-28">Status</TableHead>
            <TableHead className="w-40">Triggered by</TableHead>
            <TableHead className="w-36">Started</TableHead>
            <TableHead className="w-28">Duration</TableHead>
            <TableHead>Counts</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>{children}</TableBody>
      </Table>
    </div>
  );
}

function SkeletonRow() {
  return (
    <TableRow>
      <TableCell><Skeleton className="h-4 w-40" /></TableCell>
      <TableCell><Skeleton className="h-5 w-20 rounded-full" /></TableCell>
      <TableCell><Skeleton className="h-4 w-28" /></TableCell>
      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
      <TableCell><Skeleton className="h-4 w-48" /></TableCell>
    </TableRow>
  );
}

function StatusBadge({ run }: { run: ClassificationRun }) {
  return (
    <Badge variant={RUN_STATUS_VARIANT[run.status]}>
      {run.status === "running" ? (
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
          {RUN_STATUS_LABEL[run.status]}
        </span>
      ) : (
        RUN_STATUS_LABEL[run.status]
      )}
    </Badge>
  );
}

function countsSummary(run: ClassificationRun): string {
  if (isGenerateKind(run.kind)) {
    return `${formatNumber(run.tagsMapped)} mapped, ${formatNumber(run.tagsSkipped)} skipped of ${formatNumber(run.tagsProcessed)}`;
  }
  return `${formatNumber(run.gamesClassified)} classified, ${formatNumber(run.gamesUnclassified)} unclassified of ${formatNumber(run.gamesProcessed)}`;
}

function RunDetailDrawer({ runId, onOpenChange }: { runId: string | null; onOpenChange: (open: boolean) => void }) {
  const query = useClassificationRun(runId);
  const run = query.data;

  return (
    <Sheet open={runId !== null} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col overflow-hidden sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{run ? RUN_KIND_LABEL[run.kind] : <Skeleton className="h-5 w-40" />}</SheetTitle>
          {run && <StatusBadge run={run} />}
        </SheetHeader>

        <div className="flex-1 space-y-4 overflow-y-auto py-4">
          {query.isError ? (
            <ErrorState error={query.error} onRetry={() => void query.refetch()} />
          ) : !run ? (
            <Skeleton className="h-40 w-full" />
          ) : (
            <>
              <Section title="Summary">
                <Row label="Started" value={fmtTimestamp(run.startedAt)} />
                <Row label="Finished" value={run.finishedAt ? fmtTimestamp(run.finishedAt) : "Still running…"} />
                <Row label="Duration" value={formatDuration(run.durationMs)} />
                <Row label="Triggered by" value={run.triggeredBy ?? "—"} />
              </Section>

              {isGenerateKind(run.kind) ? (
                <Section title="Tags">
                  <Row label="Processed" value={formatNumber(run.tagsProcessed)} />
                  <Row label="Mapped" value={formatNumber(run.tagsMapped)} />
                  <Row
                    label="Skipped"
                    value={formatNumber(run.tagsSkipped)}
                    valueClassName={run.tagsSkipped > 0 ? "text-amber-600 dark:text-amber-400" : undefined}
                  />
                </Section>
              ) : (
                <Section title="Games">
                  <Row label="Processed" value={formatNumber(run.gamesProcessed)} />
                  <Row label="Classified" value={formatNumber(run.gamesClassified)} />
                  <Row
                    label="Unclassified"
                    value={formatNumber(run.gamesUnclassified)}
                    valueClassName={run.gamesUnclassified > 0 ? "text-amber-600 dark:text-amber-400" : undefined}
                  />
                </Section>
              )}

              {run.errorMessage && (
                <Section title="Error">
                  <pre className="max-h-48 overflow-y-auto whitespace-pre-wrap break-all rounded-md bg-muted p-3 font-mono text-xs text-destructive">
                    {run.errorMessage}
                  </pre>
                </Section>
              )}
            </>
          )}
        </div>

        <SheetFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-2 rounded-lg border bg-card p-4">
      <h4 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{title}</h4>
      <div className="space-y-1.5">{children}</div>
    </div>
  );
}

function Row({ label, value, valueClassName }: { label: string; value: string; valueClassName?: string }) {
  return (
    <div className="flex justify-between gap-4 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className={valueClassName ?? "text-foreground tabular-nums"}>{value}</span>
    </div>
  );
}

function fmtTimestamp(iso: string): string {
  try {
    return format(new Date(iso), "PPpp");
  } catch {
    return iso;
  }
}
