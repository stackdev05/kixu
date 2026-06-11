import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/state/ErrorState";

import { MetricCard } from "./components/MetricCard";
import { ProviderCard } from "./components/ProviderCard";
import { useDashboardStats } from "./hooks";

const METRIC_GRID = "grid grid-cols-1 gap-4 md:grid-cols-3";

export function DashboardPage() {
  const query = useDashboardStats();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Operations overview for the Kixu catalog.</p>
      </div>

      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : query.isLoading || !query.data ? (
        <DashboardSkeleton />
      ) : (
        <>
          <div className={METRIC_GRID}>
            <MetricCard label="Published" value={query.data.games.published} href="/games?status=published" />
            <MetricCard label="Drafts" value={query.data.games.drafts} tone="warning" href="/games?status=draft" />
            <MetricCard label="Total" value={query.data.games.total} href="/games" />
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold tracking-tight">Providers</h2>
            <div className={METRIC_GRID}>
              {query.data.providers.map((p) => (
                <ProviderCard
                  key={p.provider}
                  provider={p.provider}
                  gameCount={p.gameCount}
                  lastRunAt={p.lastRunAt}
                  lastRunStatus={p.lastRunStatus}
                  href={`/ingest?provider=${p.provider}`}
                />
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      <div className={METRIC_GRID}>
        {Array.from({ length: 3 }).map((_, i) => (
          <Card key={i} className="space-y-3 p-6">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-10 w-24" />
          </Card>
        ))}
      </div>
      <div className="space-y-4">
        <Skeleton className="h-6 w-28" />
        <div className={METRIC_GRID}>
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i} className="space-y-4 p-6">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-10 w-20" />
              <Skeleton className="h-4 w-32" />
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
