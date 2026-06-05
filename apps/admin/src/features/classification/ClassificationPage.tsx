import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { ErrorState } from "@/components/state/ErrorState";
import { formatNumber } from "@/lib/format";

import { useClassificationStatus, useStartClassificationRun } from "./hooks";
import {
  isGenerateKind,
  RUN_KIND_LABEL,
  type ClassificationRun,
  type ClassificationRunKind,
} from "./types";
import { ActionPanel } from "./components/ActionPanel";
import { MappingExplorer } from "./components/MappingExplorer";
import { RunHistoryPanel } from "./components/RunHistoryPanel";
import { StalenessAlerts } from "./components/StalenessAlerts";
import { StatsPanel } from "./components/StatsPanel";
import { UnmappedTagsList } from "./components/UnmappedTagsList";

const TABS = ["mappings", "unmapped", "runs"] as const;
type TabValue = (typeof TABS)[number];

export function ClassificationPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = parseTab(searchParams.get("tab"));

  const statusQ = useClassificationStatus();
  const status = statusQ.data;
  const startRunM = useStartClassificationRun();

  const [pendingKind, setPendingKind] = useState<ClassificationRunKind | null>(null);
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);

  const isRunning = Boolean(status?.activeRun);

  const setTab = useCallback(
    (value: TabValue) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value === "mappings") next.delete("tab");
          else next.set("tab", value);
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const openRun = useCallback(
    (id: string) => {
      setTab("runs");
      setSelectedRunId(id);
    },
    [setTab],
  );

  useRunCompletionToasts(status, openRun);

  const confirm = pendingKind ? CONFIRM_COPY[pendingKind](status) : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Classification</h1>
        <p className="text-sm text-muted-foreground">
          Map provider tags to your categories and classify games.
        </p>
      </div>

      {statusQ.isError ? (
        <ErrorState error={statusQ.error} onRetry={() => void statusQ.refetch()} />
      ) : (
        <>
          {status && (
            <StalenessAlerts status={status} isRunning={isRunning} onRequestRun={setPendingKind} />
          )}

          <StatsPanel status={status} loading={statusQ.isLoading} />

          <ActionPanel isRunning={isRunning} pendingKind={startRunM.isPending ? pendingKind : null} onRequestRun={setPendingKind} />

          <Tabs value={tab} onValueChange={(v) => setTab(v as TabValue)}>
            <TabsList>
              <TabsTrigger value="mappings">Mapping Explorer</TabsTrigger>
              <TabsTrigger value="unmapped">
                Unmapped Tags{status && status.unmappedTagsCount > 0 ? ` (${formatNumber(status.unmappedTagsCount)})` : ""}
              </TabsTrigger>
              <TabsTrigger value="runs">Run History</TabsTrigger>
            </TabsList>

            <TabsContent value="mappings">
              <MappingExplorer isRunning={isRunning} />
            </TabsContent>
            <TabsContent value="unmapped">
              <UnmappedTagsList
                unmappedTagsCount={status?.unmappedTagsCount ?? 0}
                isRunning={isRunning}
                onRequestRun={setPendingKind}
              />
            </TabsContent>
            <TabsContent value="runs">
              <RunHistoryPanel selectedRunId={selectedRunId} onSelectRun={setSelectedRunId} />
            </TabsContent>
          </Tabs>
        </>
      )}

      <ConfirmDialog
        open={pendingKind !== null}
        onOpenChange={(open) => {
          if (!open && !startRunM.isPending) setPendingKind(null);
        }}
        title={confirm?.title ?? ""}
        body={confirm?.body}
        confirmLabel="Continue"
        loading={startRunM.isPending}
        onConfirm={() => {
          if (!pendingKind) return;
          startRunM.mutate(pendingKind, {
            onSettled: () => setPendingKind(null),
          });
        }}
      />
    </div>
  );
}

const CONFIRM_COPY: Record<
  ClassificationRunKind,
  (status: { totalTags: number; totalGamesClassified: number; totalGamesUnclassified: number } | undefined) => {
    title: string;
    body: string;
  }
> = {
  generate_incremental: () => ({
    title: "Generate mappings (incremental)",
    body: "This will map any new tags using OpenAI. Existing mappings (including manual overrides) will be preserved. Continue?",
  }),
  generate_full: (status) => ({
    title: "Regenerate all mappings",
    body: `This will re-evaluate ALL ${formatNumber(status?.totalTags ?? 0)} tags against current categories using OpenAI. Manual overrides will be preserved. This is recommended when categories have changed. Continue?`,
  }),
  calculate: (status) => ({
    title: "Calculate games",
    body: `This will recalculate primary and secondary categories for all ${formatNumber(
      (status?.totalGamesClassified ?? 0) + (status?.totalGamesUnclassified ?? 0),
    )} games based on current mappings. Admin-set categories will be preserved. Continue?`,
  }),
};

/** Fires a toast when a previously-running run reaches a terminal state. */
function useRunCompletionToasts(
  status: ReturnType<typeof useClassificationStatus>["data"],
  openRun: (id: string) => void,
) {
  const prevActiveId = useRef<string | null>(null);

  useEffect(() => {
    if (!status) return;
    const activeId = status.activeRun?.id ?? null;
    const prev = prevActiveId.current;

    if (prev && prev !== activeId) {
      const finished = [status.lastGenerate, status.lastCalculate].find((r) => r?.id === prev);
      if (finished) notifyRunFinished(finished, openRun);
    }
    prevActiveId.current = activeId;
  }, [status, openRun]);
}

function notifyRunFinished(run: ClassificationRun, openRun: (id: string) => void) {
  if (run.status === "failed") {
    toast.error(`${RUN_KIND_LABEL[run.kind]} failed`, {
      description: run.errorMessage ?? undefined,
      action: { label: "View run", onClick: () => openRun(run.id) },
    });
    return;
  }

  const summary = isGenerateKind(run.kind)
    ? `${formatNumber(run.tagsMapped)} tags mapped`
    : `${formatNumber(run.gamesClassified)} games classified`;
  toast.success(`${RUN_KIND_LABEL[run.kind]} completed — ${summary}`);
}

function parseTab(value: string | null): TabValue {
  return TABS.includes(value as TabValue) ? (value as TabValue) : "mappings";
}
