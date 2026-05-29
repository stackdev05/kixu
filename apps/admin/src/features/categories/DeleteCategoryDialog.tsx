import { useEffect, useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/ConfirmDialog";
import { ApiError } from "@/lib/api";

import { useDeleteCategory } from "./hooks";
import type { Category } from "./types";

interface DeleteCategoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: Category | null;
}

export function DeleteCategoryDialog({
  open,
  onOpenChange,
  category,
}: DeleteCategoryDialogProps) {
  const mutation = useDeleteCategory();
  const [inUseCount, setInUseCount] = useState<number | null>(null);

  useEffect(() => {
    if (!open) setInUseCount(null);
  }, [open]);

  if (!category) return null;

  const handleConfirm = async () => {
    try {
      await mutation.mutateAsync(category.id);
      toast.success("Category deleted");
      onOpenChange(false);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && err.code === "CATEGORY_IN_USE") {
        const body = err.body as { gamesCount?: number } | null;
        const count =
          typeof body?.gamesCount === "number" ? body.gamesCount : category.gamesCount;
        setInUseCount(count);
        return;
      }
      toast.error(err instanceof Error ? err.message : "Failed to delete category");
    }
  };

  if (inUseCount !== null) {
    return (
      <ConfirmDialog
        open={open}
        onOpenChange={onOpenChange}
        title="Category in use"
        body={
          <>
            This category is used by <strong>{inUseCount}</strong>{" "}
            {inUseCount === 1 ? "game" : "games"}. Remove it from those games first.
          </>
        }
        hideConfirm
      />
    );
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Delete category "${category.name}"?`}
      body="This cannot be undone."
      confirmLabel="Delete"
      variant="destructive"
      loading={mutation.isPending}
      onConfirm={handleConfirm}
    />
  );
}
