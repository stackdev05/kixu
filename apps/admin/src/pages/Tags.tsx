import { Tags as TagsIcon } from "lucide-react";

import { EmptyState } from "@/components/state/EmptyState";

export function Tags() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Tags</h1>
        <p className="text-sm text-muted-foreground">Granular labels applied to individual games.</p>
      </div>
      <EmptyState
        icon={<TagsIcon className="h-8 w-8" />}
        title="Tags"
        description="Coming soon."
      />
    </div>
  );
}
