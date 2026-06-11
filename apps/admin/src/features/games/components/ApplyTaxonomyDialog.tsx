import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MultiSelect, type MultiSelectOption } from "@/components/MultiSelect";

import type { BulkApplyResult } from "../types";

interface Props {
  open: boolean;
  type: "tag" | "category";
  gameCount: number;
  options: MultiSelectOption[];
  onClose: () => void;
  onApply: (selectedIds: string[]) => Promise<BulkApplyResult>;
  isPending: boolean;
}

export function ApplyTaxonomyDialog({ open, type, gameCount, options, onClose, onApply, isPending }: Props) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  function handleOpenChange(next: boolean) {
    if (!next) { setSelectedIds([]); onClose(); }
  }

  async function handleSubmit() {
    if (selectedIds.length === 0) return;
    try {
      const result = await onApply(selectedIds);
      const noun = type === "tag" ? "tag" : "category";
      const nounPlural = type === "tag" ? "tags" : "categories";
      const itemLabel = selectedIds.length === 1 ? `1 ${noun}` : `${selectedIds.length} ${nounPlural}`;
      const gameLabel = gameCount === 1 ? "1 game" : `${gameCount} games`;
      toast.success(
        result.applied > 0
          ? `${itemLabel} applied to ${gameLabel}`
          : `No new links — ${itemLabel} already applied to ${gameLabel}`,
      );
      setSelectedIds([]);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to apply.");
    }
  }

  const noun = type === "tag" ? "tag" : "category";
  const nounPlural = type === "tag" ? "tags" : "categories";
  const placeholder = type === "tag" ? "Select tags…" : "Select categories…";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            Apply {nounPlural} to {gameCount === 1 ? "1 game" : `${gameCount} games`}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Select {nounPlural} to add to the selected {gameCount === 1 ? "game" : "games"}.
            Existing links are preserved.
          </p>
          <MultiSelect
            options={options}
            value={selectedIds}
            onChange={setSelectedIds}
            placeholder={placeholder}
          />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={selectedIds.length === 0 || isPending}>
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Apply {selectedIds.length > 0 ? `${selectedIds.length} ${selectedIds.length === 1 ? noun : nounPlural}` : nounPlural}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
