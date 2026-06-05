import type { ReactNode } from "react";
import { CheckCircle2, FolderSync, RefreshCw, Tags } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

import type { ClassificationRunKind, ClassificationStatus } from "../types";

interface Props {
  status: ClassificationStatus;
  isRunning: boolean;
  onRequestRun: (kind: ClassificationRunKind) => void;
}

export function StalenessAlerts({ status, isRunning, onRequestRun }: Props) {
  const alerts: ReactNode[] = [];

  if (status.unmappedTagsCount > 0) {
    alerts.push(
      <AlertCard
        key="unmapped"
        icon={Tags}
        title={`${formatNumber(status.unmappedTagsCount)} tags not yet mapped`}
        body="New tags have been added since the last mapping generation. Run an incremental generation to map them."
        action={
          <Button size="sm" disabled={isRunning} onClick={() => onRequestRun("generate_incremental")}>
            Generate (incremental)
          </Button>
        }
      />,
    );
  }

  if (status.categoriesChangedSinceMapping) {
    alerts.push(
      <AlertCard
        key="categories"
        icon={FolderSync}
        title="Categories changed since last mapping"
        body="Categories have been added or removed. A full regeneration is recommended to re-evaluate all tag mappings against the current category set."
        action={
          <Button size="sm" variant="secondary" disabled={isRunning} onClick={() => onRequestRun("generate_full")}>
            Regenerate all mappings
          </Button>
        }
      />,
    );
  }

  if (status.mappingChangedSinceCalculation) {
    alerts.push(
      <AlertCard
        key="calc"
        icon={RefreshCw}
        title="Mappings updated — recalculate games"
        body="Tag mappings have been updated since the last game calculation. Recalculate to apply the new mappings to all games."
        action={
          <Button size="sm" disabled={isRunning} onClick={() => onRequestRun("calculate")}>
            Recalculate games
          </Button>
        }
      />,
    );
  }

  if (alerts.length === 0) {
    return (
      <Card className="flex items-center gap-3 border-green-500/40 bg-green-500/5 p-4">
        <CheckCircle2 className="h-5 w-5 shrink-0 text-green-600 dark:text-green-400" />
        <p className="text-sm font-medium">Classification is up to date</p>
      </Card>
    );
  }

  return <div className="space-y-3">{alerts}</div>;
}

function AlertCard({
  icon: Icon,
  title,
  body,
  action,
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  action: ReactNode;
}) {
  return (
    <Card className={cn("flex flex-col gap-3 border-amber-500/40 bg-amber-500/5 p-4 sm:flex-row sm:items-center sm:justify-between")}>
      <div className="flex gap-3">
        <Icon className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden />
        <div>
          <p className="text-sm font-semibold">{title}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">{body}</p>
        </div>
      </div>
      <div className="shrink-0 sm:pl-4">{action}</div>
    </Card>
  );
}
