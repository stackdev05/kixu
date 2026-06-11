import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

import type { ClassificationStatus } from "../types";

interface Props {
  status: ClassificationStatus | undefined;
  loading: boolean;
}

export function StatsPanel({ status, loading }: Props) {
  if (loading || !status) {
    return (
      <div className={GRID}>
        {Array.from({ length: 5 }).map((_, i) => (
          <Card key={i} className="space-y-2 p-4">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-7 w-20" />
          </Card>
        ))}
      </div>
    );
  }

  const mappedLabel = `${formatNumber(status.totalMappings)} of ${formatNumber(status.totalTags)} tags mapped`;

  return (
    <div className={GRID}>
      <Metric label="Tags" value={formatNumber(status.totalTags)} />
      <Metric label="Mappings" value={formatNumber(status.totalMappings)} hint={mappedLabel} />
      <Metric label="Categories" value={formatNumber(status.totalCategories)} />
      <Metric label="Games classified" value={formatNumber(status.totalGamesClassified)} />
      <Metric
        label="Games unclassified"
        value={formatNumber(status.totalGamesUnclassified)}
        warning={status.totalGamesUnclassified > 0}
      />
    </div>
  );
}

const GRID = "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5";

function Metric({
  label,
  value,
  hint,
  warning,
}: {
  label: string;
  value: string;
  hint?: string;
  warning?: boolean;
}) {
  return (
    <Card className="p-4">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p
        className={cn(
          "mt-1 text-2xl font-semibold tabular-nums tracking-tight",
          warning && "text-amber-600 dark:text-amber-400",
        )}
      >
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </Card>
  );
}
