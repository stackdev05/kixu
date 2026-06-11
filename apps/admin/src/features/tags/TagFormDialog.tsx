import { SlugEntityDialog } from "@/components/entity/SlugEntityDialog";

import { useCreateTag, useUpdateTag } from "./hooks";
import type { Tag } from "./types";

interface TagFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tag: Tag | null;
}

export function TagFormDialog({ open, onOpenChange, tag }: TagFormDialogProps) {
  const createMutation = useCreateTag();
  const updateMutation = useUpdateTag();

  return (
    <SlugEntityDialog
      open={open}
      onOpenChange={onOpenChange}
      entity={tag}
      entityNoun="tag"
      description={
        tag ? undefined : "Tags are flexible labels attached to games."
      }
      nameMaxLength={60}
      slugMaxLength={40}
      isPending={createMutation.isPending || updateMutation.isPending}
      onCreate={(input) => createMutation.mutateAsync(input).then(() => undefined)}
      onUpdate={(id, patch) =>
        updateMutation.mutateAsync({ id, input: patch }).then(() => undefined)
      }
    />
  );
}
