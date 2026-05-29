import { Sprout } from "lucide-react";

import { EmptyState } from "@/components/state/EmptyState";

export function Ingest() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Ingest</h1>
        <p className="text-sm text-muted-foreground">Pipelines that pull new games from upstream sources.</p>
      </div>
      <EmptyState
        icon={<Sprout className="h-8 w-8" />}
        title="Ingest"
        description="Coming soon."
      />
    </div>
  );
}
