import { useState } from "react";
import { Loader2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { ApiError } from "@/lib/api";

import { useStartRun } from "../hooks";
import { PROVIDER_LABEL, type ProviderName } from "../types";

interface ProviderOption {
  name: ProviderName;
  description: string;
  disabled?: boolean;
}

const PROVIDER_OPTIONS: ProviderOption[] = [
  { name: "gamepix", description: "Fetches the full GamePix catalog" },
  { name: "gamemonetize", description: "Fetches the full GameMonetize catalog" },
  { name: "gamedistribution", description: "File upload required", disabled: true },
];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function NewRunDialog({ open, onOpenChange }: Props) {
  const [selected, setSelected] = useState<ProviderName | null>(null);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const mutation = useStartRun();

  function handleOpenChange(next: boolean) {
    if (!next) {
      setSelected(null);
      setInlineError(null);
    }
    onOpenChange(next);
  }

  function handleSubmit() {
    if (!selected) return;
    setInlineError(null);
    mutation.mutate(selected, {
      onSuccess: () => handleOpenChange(false),
      onError: (err) => {
        if (err instanceof ApiError && err.status === 409) {
          const body = err.body as Record<string, unknown> | null;
          const existingId = typeof body?.existingRunId === "string" ? body.existingRunId : null;
          setInlineError(
            existingId
              ? `A ${PROVIDER_LABEL[selected]} run is already in progress (ID: ${existingId.slice(0, 8)}…)`
              : `A ${PROVIDER_LABEL[selected]} run is already in progress.`,
          );
        } else {
          setInlineError(err instanceof Error ? err.message : "Failed to start run.");
        }
      },
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Start a new ingest run</DialogTitle>
        </DialogHeader>

        <p className="text-sm text-muted-foreground">
          Select a provider to begin ingesting its catalog.
        </p>

        <div className="space-y-2">
          {PROVIDER_OPTIONS.map((opt) => (
            <button
              key={opt.name}
              type="button"
              disabled={opt.disabled}
              onClick={() => setSelected(opt.name)}
              className={cn(
                "w-full rounded-lg border p-4 text-left transition-colors",
                opt.disabled
                  ? "cursor-not-allowed opacity-50"
                  : selected === opt.name
                    ? "border-primary bg-accent"
                    : "hover:bg-accent/50",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium">{PROVIDER_LABEL[opt.name]}</span>
                {opt.disabled && (
                  <Badge variant="secondary" className="text-xs">Coming soon</Badge>
                )}
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">{opt.description}</p>
            </button>
          ))}
        </div>

        {inlineError && (
          <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {inlineError}
          </p>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!selected || mutation.isPending}>
            {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Start run
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
