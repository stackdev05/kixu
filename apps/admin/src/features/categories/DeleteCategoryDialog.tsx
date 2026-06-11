import { toast } from "sonner";

import { ConfirmDialog } from "@/components/ConfirmDialog";

import { useDeleteCategory } from "./hooks";
import type { Category } from "./types";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: Category | null;
}

export function DeleteCategoryDialog({ open, onOpenChange, category }: Props) {
  const mutation = useDeleteCategory();

  if (!category) return null;

  const inUse = category.gamesCount > 0;

  async function handleConfirm() {
    try {
      const { gamesAffected } = await mutation.mutateAsync(category!.id);
      if (gamesAffected > 0) {
        toast.success(`Category deleted (${gamesAffected} ${gamesAffected === 1 ? "game" : "games"} updated)`);
      } else {
        toast.success("Category deleted");
      }
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete category");
    }
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Delete category "${category.name}"?`}
      body={
        inUse ? (
          <>
            This will remove the category from <strong>{category.gamesCount}</strong>{" "}
            {category.gamesCount === 1 ? "game" : "games"}. Delete anyway?
          </>
        ) : (
          "This cannot be undone."
        )
      }
      confirmLabel="Delete"
      variant="destructive"
      loading={mutation.isPending}
      onConfirm={handleConfirm}
    />
  );
}
