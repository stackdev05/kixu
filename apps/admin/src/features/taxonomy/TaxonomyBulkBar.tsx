import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ConfirmDialog";

import type { BulkDeleteResult, MergeResult, MergeTarget } from "../categories/types";
import { MergeDialog, type MergeItem } from "./MergeDialog";

interface Props {
  type: "category" | "tag";
  selectedItems: MergeItem[];
  allItems: MergeItem[];
  onClearSelection: () => void;
  onMerge: (args: { sourceIds: string[]; target: MergeTarget }) => Promise<MergeResult>;
  onBulkDelete: (ids: string[]) => Promise<BulkDeleteResult>;
  isMergePending: boolean;
  isDeletePending: boolean;
}

function buildDeleteToast(result: BulkDeleteResult, noun: string, nounPlural: string): string {
  const parts: string[] = [];
  if (result.deleted > 0) parts.push(`${result.deleted} ${result.deleted === 1 ? noun : nounPlural} deleted`);
  if (result.gamesAffected > 0) parts.push(`${result.gamesAffected} game${result.gamesAffected === 1 ? "" : "s"} updated`);
  return parts.join(", ") || "No changes made";
}

export function TaxonomyBulkBar({
  type, selectedItems, allItems, onClearSelection,
  onMerge, onBulkDelete, isMergePending, isDeletePending,
}: Props) {
  const [mergeOpen, setMergeOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const noun = type === "category" ? "category" : "tag";
  const nounPlural = type === "category" ? "categories" : "tags";
  const count = selectedItems.length;

  if (count === 0) return null;

  async function handleDelete() {
    try {
      const result = await onBulkDelete(selectedItems.map((i) => i.id));
      toast.success(buildDeleteToast(result, noun, nounPlural));
      onClearSelection();
      setDeleteOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Bulk delete failed.");
    }
  }

  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 px-6 py-3 shadow-lg backdrop-blur md:pl-[15rem]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium">
              <b className="text-amber-600 dark:text-amber-400">{count}</b>{" "}
              {count === 1 ? noun : nounPlural} selected
            </span>
            <button
              type="button"
              onClick={onClearSelection}
              className="text-muted-foreground underline underline-offset-2 hover:text-foreground"
            >
              Clear
            </button>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              disabled={count < 2 || isMergePending || isDeletePending}
              onClick={() => setMergeOpen(true)}
            >
              {isMergePending && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
              Merge
            </Button>
            <Button
              size="sm"
              variant="destructive"
              disabled={isMergePending || isDeletePending}
              onClick={() => setDeleteOpen(true)}
            >
              {isDeletePending && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
              Delete
            </Button>
          </div>
        </div>
      </div>

      <MergeDialog
        open={mergeOpen}
        type={type}
        selectedItems={selectedItems}
        allItems={allItems}
        onClose={() => setMergeOpen(false)}
        onClearSelection={onClearSelection}
        onMutate={onMerge}
        isPending={isMergePending}
      />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={(o) => { if (!o) setDeleteOpen(false); }}
        title={`Delete ${count} ${count === 1 ? noun : nounPlural}?`}
        description={`This will remove the selected ${nounPlural} and unlink them from any games. This cannot be undone.`}
        confirmLabel="Delete"
        variant="destructive"
        loading={isDeletePending}
        onConfirm={handleDelete}
      />
    </>
  );
}
