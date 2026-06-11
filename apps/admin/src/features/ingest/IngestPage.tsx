import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { NewRunDialog } from "./components/NewRunDialog";
import { RunDetailDrawer } from "./components/RunDetailDrawer";
import { RunHistoryTable } from "./components/RunHistoryTable";
import { useIngestFilters } from "./useIngestFilters";
import { PROVIDER_LABEL, STATUS_LABEL, PROVIDER_NAMES, RUN_STATUSES } from "./types";

const ALL = "__all__";

export function IngestPage() {
  const { params, set } = useIngestFilters();
  const hasActiveFilters = Boolean(params.provider || params.status);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Ingest</h1>
          <p className="text-sm text-muted-foreground">
            Run history and catalog ingestion controls.
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="h-4 w-4" />
          New ingest run
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={params.provider ?? ALL}
          onValueChange={(v) => set({ provider: v === ALL ? undefined : v as typeof params.provider })}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All providers" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All providers</SelectItem>
            {PROVIDER_NAMES.map((p) => (
              <SelectItem key={p} value={p}>{PROVIDER_LABEL[p]}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={params.status ?? ALL}
          onValueChange={(v) => set({ status: v === ALL ? undefined : v as typeof params.status })}
        >
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All statuses</SelectItem>
            {RUN_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>{STATUS_LABEL[s]}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={() => set({ provider: undefined, status: undefined })}>
            <X className="h-4 w-4" />
            Clear filters
          </Button>
        )}
      </div>

      <RunHistoryTable
        filters={params}
        hasActiveFilters={hasActiveFilters}
        onSetFilters={set}
        onNewRun={() => setDialogOpen(true)}
        onRowClick={setSelectedRunId}
      />

      <NewRunDialog open={dialogOpen} onOpenChange={setDialogOpen} />
      <RunDetailDrawer runId={selectedRunId} onOpenChange={(open) => { if (!open) setSelectedRunId(null); }} />
    </div>
  );
}
