import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Sprout } from "lucide-react";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/state/EmptyState";
import { ErrorState } from "@/components/state/ErrorState";

import { GameDetailDrawer } from "./GameDetailDrawer";
import { GamesFilterBar } from "./GamesFilterBar";
import { GamesPagination } from "./GamesPagination";
import { GamesTable } from "./GamesTable";
import { useGames } from "./hooks";
import { useGamesFilters } from "./useGamesFilters";
import { useColumnVisibility } from "./columns";

export function GamesPage() {
  const filters = useGamesFilters();
  const columnVisibility = useColumnVisibility();
  const query = useGames(filters.params);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const total = query.data?.total ?? 0;
  const rows = query.data?.data ?? [];
  const showInitialLoading = query.isLoading;
  const showError = query.isError;
  const showResults = !showError && (showInitialLoading || rows.length > 0);
  const showEmpty = !showError && !showInitialLoading && rows.length === 0;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Games</h1>
          <p className="text-sm text-muted-foreground">
            Browse and review the catalog. Edit and status workflow ship in KIX-P2-05.
          </p>
        </div>
        <Button asChild>
          <Link to="/games/new">
            <Plus className="h-4 w-4" />
            Create game
          </Link>
        </Button>
      </div>

      <GamesFilterBar filters={filters} columnVisibility={columnVisibility} />

      {showError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : showResults ? (
        <>
          <GamesTable
            rows={rows}
            isLoading={showInitialLoading}
            isFetching={query.isFetching}
            filters={filters}
            columnVisibility={columnVisibility}
            onRowClick={(g) => setSelectedId(g.id)}
          />
          <GamesPagination
            total={total}
            page={filters.params.page}
            limit={filters.params.limit}
            onPageChange={(page) => filters.set({ page })}
            onPageSizeChange={(limit) => filters.set({ limit, page: 1 })}
          />
        </>
      ) : showEmpty ? (
        filters.hasActiveFilters ? (
          <EmptyState
            title="No matches"
            description="No games match these filters."
            action={
              <Button variant="outline" onClick={filters.clearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={<Sprout className="h-8 w-8" />}
            title="No games yet"
            description="Run an ingest or create one manually to populate the catalog."
            action={
              <Button asChild variant="outline">
                <Link to="/ingest">Go to Ingest</Link>
              </Button>
            }
          />
        )
      ) : null}

      <GameDetailDrawer
        gameId={selectedId}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
      />
    </div>
  );
}
