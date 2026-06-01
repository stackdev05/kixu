import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";

import { PAGE_SIZE_OPTIONS } from "@/components/PageSizeSelect";
import { parseAllowedInt, parseEnum, parsePositiveInt } from "@/lib/filterParams";

import { PROVIDER_NAMES, RUN_STATUSES, type ProviderName, type RunStatus } from "./types";

export const DEFAULT_INGEST_LIMIT = 25;

export interface IngestFilterParams {
  provider?: ProviderName;
  status?: RunStatus;
  page: number;
  limit: number;
}

export function useIngestFilters() {
  const [searchParams, setSearchParams] = useSearchParams();

  const params: IngestFilterParams = useMemo(() => ({
    provider: parseEnum<ProviderName>(searchParams.get("provider"), PROVIDER_NAMES),
    status: parseEnum<RunStatus>(searchParams.get("status"), RUN_STATUSES),
    page: parsePositiveInt(searchParams.get("page"), 1),
    limit: parseAllowedInt(searchParams.get("limit"), DEFAULT_INGEST_LIMIT, PAGE_SIZE_OPTIONS),
  }), [searchParams]);

  const set = useCallback((patch: Partial<IngestFilterParams>) => {
    const pushToHistory = "page" in patch && !("provider" in patch) && !("status" in patch) && !("limit" in patch);

    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);

      if ("provider" in patch) {
        if (patch.provider) next.set("provider", patch.provider);
        else next.delete("provider");
        next.delete("page");
      }
      if ("status" in patch) {
        if (patch.status) next.set("status", patch.status);
        else next.delete("status");
        next.delete("page");
      }
      if ("limit" in patch && patch.limit !== undefined) {
        if (patch.limit === DEFAULT_INGEST_LIMIT) next.delete("limit");
        else next.set("limit", String(patch.limit));
        next.delete("page");
      }
      if ("page" in patch && patch.page !== undefined) {
        if (patch.page === 1) next.delete("page");
        else next.set("page", String(patch.page));
      }

      return next;
    }, { replace: !pushToHistory });
  }, [setSearchParams]);

  return { params, set };
}

