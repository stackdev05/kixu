import { toast } from "sonner";

import { ConfirmDialog } from "@/components/ConfirmDialog";

import { useDeleteTag } from "./hooks";
import type { Tag } from "./types";

interface DeleteTagDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tag: Tag | null;
}

export function DeleteTagDialog({ open, onOpenChange, tag }: DeleteTagDialogProps) {
  const mutation = useDeleteTag();

  if (!tag) return null;

  const inUse = tag.gamesCount > 0;

  const handleConfirm = async () => {
    try {
      const { gamesAffected } = await mutation.mutateAsync(tag.id);
      if (gamesAffected > 0) {
        toast.success(`Tag deleted (${gamesAffected} ${gamesAffected === 1 ? "game" : "games"} updated)`);
      } else {
        toast.success("Tag deleted");
      }
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete tag");
    }
  };

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Delete tag "${tag.name}"?`}
      body={
        inUse ? (
          <>
            This will remove the tag from <strong>{tag.gamesCount}</strong>{" "}
            {tag.gamesCount === 1 ? "game" : "games"}. Delete anyway?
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
