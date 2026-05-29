import { Gamepad2 } from "lucide-react";

import { EmptyState } from "@/components/state/EmptyState";

export function Games() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Games</h1>
        <p className="text-sm text-muted-foreground">Catalog of every game in Kixu.</p>
      </div>
      <EmptyState
        icon={<Gamepad2 className="h-8 w-8" />}
        title="Games"
        description="Coming soon."
      />
    </div>
  );
}
