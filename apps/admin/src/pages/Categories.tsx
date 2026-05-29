import { FolderKanban } from "lucide-react";

import { EmptyState } from "@/components/state/EmptyState";

export function Categories() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Categories</h1>
        <p className="text-sm text-muted-foreground">Top-level groupings used to browse games.</p>
      </div>
      <EmptyState
        icon={<FolderKanban className="h-8 w-8" />}
        title="Categories"
        description="Coming soon."
      />
    </div>
  );
}
