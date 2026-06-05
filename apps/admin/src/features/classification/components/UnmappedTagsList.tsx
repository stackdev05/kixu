import { useEffect, useState } from "react";
import { CheckCircle2, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Pagination } from "@/components/Pagination";
import { EmptyState } from "@/components/state/EmptyState";
import { ErrorState } from "@/components/state/ErrorState";
import { useCategoryOptions } from "@/features/categories/hooks";
import { formatNumber } from "@/lib/format";

import { useMappings } from "../hooks";
import { useDebouncedValue } from "../useDebouncedValue";
import type { ClassificationRunKind, MappingRow } from "../types";
import { OverrideMappingDialog } from "./OverrideMappingDialog";
import { TagChip } from "./TagsPane";

const LIMIT = 60;

interface Props {
  unmappedTagsCount: number;
  isRunning: boolean;
  onRequestRun: (kind: ClassificationRunKind) => void;
}

export function UnmappedTagsList({ unmappedTagsCount, isRunning, onRequestRun }: Props) {
  const categoriesQ = useCategoryOptions();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [overrideTag, setOverrideTag] = useState<MappingRow | null>(null);
  const debounced = useDebouncedValue(search).trim();

  useEffect(() => setPage(1), [debounced]);

  const query = useMappings({ unmappedOnly: true, search: debounced || undefined, page, limit: LIMIT }, isRunning);
  const rows = query.data?.data ?? [];
  const total = query.data?.total ?? 0;

  if (unmappedTagsCount === 0 && !debounced) {
    return (
      <EmptyState
        icon={<CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />}
        title="All tags have been processed"
        description="Every tag has a mapping. New tags will appear here after the next ingest."
      />
    );
  }

  return (
    <div className="space-y-4">
      <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold">Unmapped tags ({formatNumber(unmappedTagsCount)})</p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            These tags haven&apos;t been processed yet. Run an incremental generation to map them, or assign one
            manually below.
          </p>
        </div>
        <Button
          size="sm"
          className="shrink-0"
          disabled={isRunning}
          onClick={() => onRequestRun("generate_incremental")}
        >
          Generate (incremental)
        </Button>
      </Card>

      <div className="relative max-w-sm">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter unmapped tags…"
          className="pl-8"
        />
      </div>

      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : query.isLoading ? (
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 12 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-40" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState title="No matches" description="No unmapped tags match your search." />
      ) : (
        <div className="flex flex-wrap gap-2">
          {rows.map((row) => (
            <TagChip key={row.tagId} row={row} onClick={() => setOverrideTag(row)} />
          ))}
        </div>
      )}

      <Pagination total={total} page={page} limit={LIMIT} onPageChange={setPage} />

      <OverrideMappingDialog
        tag={overrideTag}
        categories={categoriesQ.data ?? []}
        onOpenChange={(open) => {
          if (!open) setOverrideTag(null);
        }}
      />
    </div>
  );
}
