import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { ApiError } from "@/lib/api";

import { getRun, listRuns, startRun, type ListRunsParams } from "./api";
import { PROVIDER_LABEL, type ProviderName, type StartRunResult } from "./types";

export function useRuns(params: ListRunsParams) {
  return useQuery({
    queryKey: ["ingest", "runs", params],
    queryFn: () => listRuns(params),
    placeholderData: keepPreviousData,
    refetchInterval: 10_000,
  });
}

export function useRun(id: string | null) {
  return useQuery({
    queryKey: ["ingest", "runs", id],
    queryFn: () => getRun(id!),
    enabled: id !== null,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === "running" ? 10_000 : false;
    },
  });
}

export interface StartRunArgs {
  provider: ProviderName;
  file?: File;
}

export function useStartRun() {
  const qc = useQueryClient();
  return useMutation<StartRunResult, Error, StartRunArgs>({
    mutationFn: ({ provider, file }) => startRun(provider, file),
    onSuccess: (run) => {
      void qc.invalidateQueries({ queryKey: ["ingest", "runs"] });
      toast.success(`${PROVIDER_LABEL[run.provider]} run started`);
    },
    onError: (err) => {
      if (err instanceof ApiError && err.status === 409) {
        return;
      }
      toast.error(err.message);
    },
  });
}
