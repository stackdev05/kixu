import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { ApiError } from "@/lib/api";

import {
  clearMapping,
  getRun,
  getStatus,
  getMappingsSummary,
  listMappings,
  listRuns,
  overrideMapping,
  startRun,
  type ListMappingsParams,
  type ListRunsParams,
} from "./api";
import { RUN_KIND_LABEL, type ClassificationRunKind } from "./types";

const POLL_MS = 10_000;

export function useClassificationStatus() {
  return useQuery({
    queryKey: ["classification", "status"],
    queryFn: getStatus,
    refetchInterval: (query) => (query.state.data?.activeRun ? POLL_MS : false),
  });
}

export function useMappingsSummary(isRunning: boolean) {
  return useQuery({
    queryKey: ["classification", "mappings", "summary"],
    queryFn: getMappingsSummary,
    refetchInterval: isRunning ? POLL_MS : false,
  });
}

export function useMappings(params: ListMappingsParams, isRunning: boolean) {
  return useQuery({
    queryKey: ["classification", "mappings", params],
    queryFn: () => listMappings(params),
    placeholderData: keepPreviousData,
    refetchInterval: isRunning ? POLL_MS : false,
  });
}

export function useClassificationRuns(params: ListRunsParams) {
  return useQuery({
    queryKey: ["classification", "runs", params],
    queryFn: () => listRuns(params),
    placeholderData: keepPreviousData,
    refetchInterval: POLL_MS,
  });
}

export function useClassificationRun(id: string | null) {
  return useQuery({
    queryKey: ["classification", "runs", id],
    queryFn: () => getRun(id!),
    enabled: id !== null,
    refetchInterval: (query) => (query.state.data?.status === "running" ? POLL_MS : false),
  });
}

export function useOverrideMapping() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ tagId, categoryId }: { tagId: string; categoryId: string | null }) =>
      overrideMapping(tagId, categoryId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["classification", "mappings"] });
      void qc.invalidateQueries({ queryKey: ["classification", "status"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useClearMapping() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (tagId: string) => clearMapping(tagId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["classification", "mappings"] });
      void qc.invalidateQueries({ queryKey: ["classification", "status"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useStartClassificationRun() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (kind: ClassificationRunKind) => startRun(kind),
    onSuccess: (run) => {
      void qc.invalidateQueries({ queryKey: ["classification", "status"] });
      void qc.invalidateQueries({ queryKey: ["classification", "runs"] });
      toast.success(`${RUN_KIND_LABEL[run.kind]} started`);
    },
    onError: (err) => {
      if (err instanceof ApiError && err.status === 409) {
        toast.error("A classification run is already in progress");
        return;
      }
      toast.error(err instanceof Error ? err.message : "Failed to start run");
    },
  });
}
