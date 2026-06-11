import { Loader2, Sparkles, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

import type { ClassificationRunKind } from "../types";

interface Props {
  isRunning: boolean;
  pendingKind: ClassificationRunKind | null;
  onRequestRun: (kind: ClassificationRunKind) => void;
}

export function ActionPanel({ isRunning, pendingKind, onRequestRun }: Props) {
  return (
    <Card className="space-y-3 p-4">
      <h2 className="text-sm font-semibold">Actions</h2>
      <div className="flex flex-wrap gap-2">
        <RunButton
          kind="generate_incremental"
          label="Generate (incremental)"
          icon={Sparkles}
          isRunning={isRunning}
          pendingKind={pendingKind}
          onRequestRun={onRequestRun}
        />
        <RunButton
          kind="generate_full"
          label="Generate (full)"
          icon={Sparkles}
          variant="secondary"
          isRunning={isRunning}
          pendingKind={pendingKind}
          onRequestRun={onRequestRun}
        />
        <RunButton
          kind="calculate"
          label="Calculate games"
          icon={RefreshCw}
          isRunning={isRunning}
          pendingKind={pendingKind}
          onRequestRun={onRequestRun}
        />
      </div>
    </Card>
  );
}

function RunButton({
  kind,
  label,
  icon: Icon,
  variant = "default",
  isRunning,
  pendingKind,
  onRequestRun,
}: {
  kind: ClassificationRunKind;
  label: string;
  icon: typeof Sparkles;
  variant?: "default" | "secondary";
  isRunning: boolean;
  pendingKind: ClassificationRunKind | null;
  onRequestRun: (kind: ClassificationRunKind) => void;
}) {
  const busy = pendingKind === kind;
  const button = (
    <Button variant={variant} disabled={isRunning} onClick={() => onRequestRun(kind)}>
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Icon className="h-4 w-4" />}
      {label}
    </Button>
  );

  if (!isRunning) return button;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {/* span wrapper so the tooltip works on a disabled button */}
        <span tabIndex={0}>{button}</span>
      </TooltipTrigger>
      <TooltipContent>A classification run is in progress</TooltipContent>
    </Tooltip>
  );
}
