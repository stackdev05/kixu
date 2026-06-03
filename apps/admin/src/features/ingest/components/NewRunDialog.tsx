import { useRef, useState } from "react";
import { Loader2, Paperclip, X } from "lucide-react";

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

const MAX_FILE_BYTES = 100 * 1024 * 1024;

interface ProviderOption {
  name: ProviderName;
  description: string;
}

const PROVIDER_OPTIONS: ProviderOption[] = [
  { name: "gamepix", description: "Fetches the full GamePix catalog" },
  { name: "gamemonetize", description: "Fetches the full GameMonetize catalog" },
  { name: "gamedistribution", description: "Upload a GameDistribution catalog JSON file" },
];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function NewRunDialog({ open, onOpenChange }: Props) {
  const [selected, setSelected] = useState<ProviderName | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mutation = useStartRun();

  function handleOpenChange(next: boolean) {
    if (!next && mutation.isPending) return;
    if (!next) {
      setSelected(null);
      setFile(null);
      setFileError(null);
      setInlineError(null);
    }
    onOpenChange(next);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0] ?? null;
    setFileError(null);
    if (!picked) {
      setFile(null);
      return;
    }
    if (picked.size > MAX_FILE_BYTES) {
      setFileError(`File is too large (${formatBytes(picked.size)}). Maximum is 100 MB.`);
      setFile(null);
      e.target.value = "";
      return;
    }
    if (!picked.name.endsWith(".json") && picked.type !== "application/json") {
      setFileError("File must be a JSON file (.json).");
      setFile(null);
      e.target.value = "";
      return;
    }
    setFile(picked);
  }

  function clearFile() {
    setFile(null);
    setFileError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  const isGD = selected === "gamedistribution";
  const canSubmit = selected !== null && (!isGD || (file !== null && !fileError));

  function handleSubmit() {
    if (!selected || !canSubmit) return;
    setInlineError(null);
    mutation.mutate(
      { provider: selected, file: file ?? undefined },
      {
        onSuccess: () => handleOpenChange(false),
        onError: (err) => {
          if (err instanceof ApiError && err.status === 409) {
            const body = err.body as Record<string, unknown> | null;
            const existingId = typeof body?.existingRunId === "string" ? body.existingRunId : null;
            setInlineError(
              existingId
                ? `A ${PROVIDER_LABEL[selected]} run is already in progress \n (ID: ${existingId.slice(0, 8)}…)`
                : `A ${PROVIDER_LABEL[selected]} run is already in progress.`,
            );
          } else if (err instanceof ApiError && err.status === 413) {
            setInlineError("File too large (max 100 MB).");
          } else {
            setInlineError(err instanceof Error ? err.message : "Failed to start run.");
          }
        },
      },
    );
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
              onClick={() => {
                setSelected(opt.name);
                setFile(null);
                setFileError(null);
                if (fileInputRef.current) fileInputRef.current.value = "";
              }}
              className={cn(
                "w-full rounded-lg border p-4 text-left transition-colors",
                selected === opt.name
                  ? "border-primary bg-accent"
                  : "hover:bg-accent/50",
              )}
            >
              <span className="text-sm font-medium">{PROVIDER_LABEL[opt.name]}</span>
              <p className="mt-0.5 text-xs text-muted-foreground">{opt.description}</p>
            </button>
          ))}
        </div>

        {isGD && (
          <div className="space-y-2">
            <label className="text-sm font-medium">Catalog file (JSON)</label>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => fileInputRef.current?.click()}
              >
                <Paperclip className="h-4 w-4" />
                {file ? "Replace file" : "Choose file"}
              </Button>
              {file && (
                <div className="flex min-w-0 flex-1 items-center gap-1.5 text-sm text-muted-foreground">
                  <span className="truncate">{file.name}</span>
                  <span className="shrink-0">({formatBytes(file.size)})</span>
                  <button
                    type="button"
                    onClick={clearFile}
                    className="shrink-0 hover:text-foreground"
                    aria-label="Remove file"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleFileChange}
            />
            {fileError && (
              <p className="text-xs text-destructive">{fileError}</p>
            )}
          </div>
        )}

        {inlineError && (
          <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {inlineError}
          </p>
        )}

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={mutation.isPending}
          >
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!canSubmit || mutation.isPending}>
            {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Start run
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
