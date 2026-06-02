import type { ReactNode } from 'react';
import { format } from "date-fns";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/state/ErrorState";
import { formatDuration } from "@/lib/format";

import { useRun } from "../hooks";
import { PROVIDER_CLASS, PROVIDER_LABEL, STATUS_LABEL, STATUS_VARIANT } from "../types";

const numberFmt = new Intl.NumberFormat("en-US");

interface Props {
  runId: string | null;
  onOpenChange: (open: boolean) => void;
}

export function RunDetailDrawer({ runId, onOpenChange }: Props) {
  const query = useRun(runId);
  const run = query.data;

  return (
    <Sheet open={runId !== null} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col overflow-hidden sm:max-w-lg">
        <SheetHeader>
          <SheetTitle className="pr-8 font-mono text-sm font-medium">
            {run ? truncateId(run.id) : <Skeleton className="h-5 w-48" />}
          </SheetTitle>
          {run && (
            <div className="flex items-center gap-2">
              <Badge variant="outline" className={PROVIDER_CLASS[run.provider]}>
                {PROVIDER_LABEL[run.provider]}
              </Badge>
              <Badge variant={STATUS_VARIANT[run.status]}>
                {STATUS_LABEL[run.status]}
              </Badge>
            </div>
          )}
        </SheetHeader>

        <div className="flex-1 overflow-y-auto space-y-4 py-4">
          {query.isError ? (
            <ErrorState error={query.error} onRetry={() => void query.refetch()} />
          ) : !run ? (
            <DrawerSkeleton />
          ) : (
            <>
              <Section title="Summary">
                <Row label="Started" value={fmtTimestamp(run.startedAt)} />
                <Row
                  label="Finished"
                  value={run.finishedAt ? fmtTimestamp(run.finishedAt) : "Still running…"}
                />
                <Row label="Duration" value={formatDuration(run.durationMs)} />
                {(run.status === "running" || run.status === "failed") && (
                  <Row label="Progress" value={`${run.progress}%`} />
                )}
                <Row label="Triggered by" value={run.triggeredBy ?? "—"} />
              </Section>

              <Section title="Counts">
                <Row label="Inserted" value={numberFmt.format(run.gamesInserted)} />
                <Row label="Updated" value={numberFmt.format(run.gamesUpdated)} />
                <Row
                  label="Skipped"
                  value={numberFmt.format(run.gamesSkipped)}
                  valueClassName={run.gamesSkipped > 0 ? "text-amber-600 dark:text-amber-400" : undefined}
                />
              </Section>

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
    <div className="rounded-lg border bg-card p-4 space-y-2">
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

function DrawerSkeleton() {
  return (
    <div className="space-y-4">
      {[4, 3].map((rows, i) => (
        <div key={i} className="rounded-lg border bg-card p-4 space-y-2">
          <Skeleton className="h-3 w-16" />
          {Array.from({ length: rows }).map((_, j) => (
            <div key={j} className="flex justify-between">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-32" />
            </div>
          ))}
        </div>
      ))}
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

function truncateId(id: string): string {
  if (id.length <= 16) return id;
  return `${id.slice(0, 6)}…${id.slice(-6)}`;
}
