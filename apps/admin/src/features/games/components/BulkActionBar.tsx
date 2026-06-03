import { useState } from "react";
import { Loader2, Tag, FolderKanban } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ConfirmDialog";

import { useBulkSetStatus, useBulkApplyTags, useBulkApplyCategories, useBulkDeleteGames, useCategoryOptions, useTagOptions } from "../hooks";
import type { BulkStatusResult, GameStatus } from "../types";
import { ApplyTaxonomyDialog } from "./ApplyTaxonomyDialog";

interface Props {
  selectedIds: Set<string>;
  onClearSelection: () => void;
}

interface BulkAction {
  status: GameStatus;
  label: string;
  variant: "default" | "destructive";
  body: (n: number) => string;
}

const ACTIONS: BulkAction[] = [
  {
    status: "published",
    label: "Publish",
    variant: "default",
    body: (n) => `Publish ${n} game${n === 1 ? "" : "s"}? They will be visible to players.`,
  },
  {
    status: "rejected",
    label: "Reject",
    variant: "destructive",
    body: (n) => `Reject ${n} game${n === 1 ? "" : "s"}? They will be hidden from players.`,
  },
  {
    status: "draft",
    label: "Move to draft",
    variant: "default",
    body: (n) => `Move ${n} game${n === 1 ? "" : "s"} back to draft? They will be hidden from players.`,
  },
];

function buildToast(result: BulkStatusResult, status: GameStatus): string {
  const verb =
    status === "published" ? "published" : status === "rejected" ? "rejected" : "moved to draft";
  const parts: string[] = [];
  if (result.updated > 0) parts.push(`${result.updated} ${verb}`);
  if (result.unchanged > 0) parts.push(`${result.unchanged} already ${verb}`);
  if (result.notFound > 0) parts.push(`${result.notFound} not found`);
  return parts.join(", ") || "No changes made";
}

export function BulkActionBar({ selectedIds, onClearSelection }: Props) {
  const [pendingStatus, setPendingStatus] = useState<GameStatus | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const mutation = useBulkSetStatus();
  const deleteM = useBulkDeleteGames();
  const count = selectedIds.size;
  const applyTagsM = useBulkApplyTags();
  const applyCatsM = useBulkApplyCategories();
  const tagsQ = useTagOptions();
  const catsQ = useCategoryOptions();
  const [applyTagsOpen, setApplyTagsOpen] = useState(false);
  const [applyCatsOpen, setApplyCatsOpen] = useState(false);

  if (count === 0) return null;

  const anyPending = mutation.isPending || deleteM.isPending || applyTagsM.isPending || applyCatsM.isPending;

  function handleConfirm() {
    if (!pendingStatus) return;
    const target = pendingStatus;
    mutation.mutate(
      { gameIds: Array.from(selectedIds), status: target },
      {
        onSuccess: (result) => {
          const msg = buildToast(result, target);
          if (result.updated === 0) toast.warning(msg);
          else toast.success(msg);
          onClearSelection();
          setPendingStatus(null);
        },
        onError: (err) => {
          const body = (err as unknown as { body?: { code?: string } }).body;
          if (body?.code === "BULK_LIMIT_EXCEEDED") {
            toast.error("Maximum 500 games per bulk action.");
          } else {
            toast.error(err.message || "Bulk action failed.");
          }
          setPendingStatus(null);
        },
      },
    );
  }

  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 px-6 py-3 shadow-lg backdrop-blur md:pl-[15rem]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium">
            <b className="text-amber-600 dark:text-amber-400">{count}</b> game{count === 1 ? "" : "s"} selected
          </span>
          <button
            type="button"
            onClick={onClearSelection}
            className="text-muted-foreground underline-offset-2 hover:text-foreground underline"
          >
            Clear
          </button>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={anyPending}
            onClick={() => setApplyTagsOpen(true)}
          >
            <Tag className="mr-1.5 h-3.5 w-3.5" />
            Apply Tags
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={anyPending}
            onClick={() => setApplyCatsOpen(true)}
          >
            <FolderKanban className="mr-1.5 h-3.5 w-3.5" />
            Apply Categories
          </Button>
          {ACTIONS.map((action) => (
            <Button
              key={action.status}
              size="sm"
              variant={action.variant}
              disabled={anyPending}
              onClick={() => setPendingStatus(action.status)}
            >
              {mutation.isPending && pendingStatus === action.status && (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              )}
              {action.label}
            </Button>
          ))}
          <Button
            size="sm"
            variant="destructive"
            disabled={anyPending}
            onClick={() => setDeleteOpen(true)}
          >
            {deleteM.isPending && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
            Delete
          </Button>
        </div>
        </div>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={(o) => { if (!o) setDeleteOpen(false); }}
        title={`Delete ${count} game${count === 1 ? "" : "s"}?`}
        description="This permanently removes the selected games and all their taxonomy links. This cannot be undone."
        confirmLabel="Delete"
        variant="destructive"
        loading={deleteM.isPending}
        onConfirm={() => {
          deleteM.mutate(Array.from(selectedIds), {
            onSuccess: (result) => {
              toast.success(result.deleted > 0 ? `${result.deleted} game${result.deleted === 1 ? "" : "s"} deleted` : "No games were deleted");
              onClearSelection();
              setDeleteOpen(false);
            },
            onError: (err) => {
              toast.error(err.message || "Bulk delete failed.");
              setDeleteOpen(false);
            },
          });
        }}
      />

      {ACTIONS.map((action) => (
        <ConfirmDialog
          key={action.status}
          open={pendingStatus === action.status}
          onOpenChange={(open) => {
            if (!open) setPendingStatus(null);
          }}
          title={`${action.label} ${count} game${count === 1 ? "" : "s"}`}
          description={action.body(count)}
          confirmLabel={action.label}
          variant={action.variant}
          loading={mutation.isPending}
          onConfirm={handleConfirm}
        />
      ))}
      <ApplyTaxonomyDialog
        open={applyTagsOpen}
        type="tag"
        gameCount={count}
        options={(tagsQ.data ?? []).map((t) => ({ value: t.id, label: t.name }))}
        onClose={() => setApplyTagsOpen(false)}
        onApply={(tagIds) => applyTagsM.mutateAsync({ gameIds: Array.from(selectedIds), tagIds })}
        isPending={applyTagsM.isPending}
      />
      <ApplyTaxonomyDialog
        open={applyCatsOpen}
        type="category"
        gameCount={count}
        options={(catsQ.data ?? []).map((c) => ({ value: c.id, label: c.name }))}
        onClose={() => setApplyCatsOpen(false)}
        onApply={(categoryIds) => applyCatsM.mutateAsync({ gameIds: Array.from(selectedIds), categoryIds })}
        isPending={applyCatsM.isPending}
      />
    </>
  );
}
