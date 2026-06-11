import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";

import { PAGE_SIZE_OPTIONS } from "@/components/PageSizeSelect";
import { parseAllowedInt, parseEnum, parsePositiveInt } from "@/lib/filterParams";

import { RUN_KINDS, RUN_STATUSES, type ClassificationRunKind, type ClassificationRunStatus } from "./types";

export const DEFAULT_RUNS_LIMIT = 25;

export interface RunFilterParams {
  kind?: ClassificationRunKind;
  status?: ClassificationRunStatus;
  page: number;
  limit: number;
}

export function useClassificationRunFilters() {
  const [searchParams, setSearchParams] = useSearchParams();

  const params: RunFilterParams = useMemo(
    () => ({
      kind: parseEnum<ClassificationRunKind>(searchParams.get("kind"), RUN_KINDS),
      status: parseEnum<ClassificationRunStatus>(searchParams.get("status"), RUN_STATUSES),
      page: parsePositiveInt(searchParams.get("page"), 1),
      limit: parseAllowedInt(searchParams.get("limit"), DEFAULT_RUNS_LIMIT, PAGE_SIZE_OPTIONS),
    }),
    [searchParams],
  );

  const set = useCallback(
    (patch: Partial<RunFilterParams>) => {
      const pageOnly = "page" in patch && !("kind" in patch) && !("status" in patch) && !("limit" in patch);

      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if ("kind" in patch) {
            if (patch.kind) next.set("kind", patch.kind);
            else next.delete("kind");
            next.delete("page");
          }
          if ("status" in patch) {
            if (patch.status) next.set("status", patch.status);
            else next.delete("status");
            next.delete("page");
          }
          if ("limit" in patch && patch.limit !== undefined) {
            if (patch.limit === DEFAULT_RUNS_LIMIT) next.delete("limit");
            else next.set("limit", String(patch.limit));
            next.delete("page");
          }
          if ("page" in patch && patch.page !== undefined) {
            if (patch.page === 1) next.delete("page");
            else next.set("page", String(patch.page));
          }
          return next;
        },
        { replace: !pageOnly },
      );
    },
    [setSearchParams],
  );

  return { params, set };
}
