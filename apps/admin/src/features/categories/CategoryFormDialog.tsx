import { SlugEntityDialog } from "@/components/entity/SlugEntityDialog";

import { useCreateCategory, useUpdateCategory } from "./hooks";
import type { Category } from "./types";

interface CategoryFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: Category | null;
}

export function CategoryFormDialog({
  open,
  onOpenChange,
  category,
}: CategoryFormDialogProps) {
  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();

  return (
    <SlugEntityDialog
      open={open}
      onOpenChange={onOpenChange}
      entity={category}
      entityNoun="category"
      description={
        category
          ? undefined
          : "Categories are top-level groupings used to browse games."
      }
      nameMaxLength={100}
      slugMaxLength={60}
      isPending={createMutation.isPending || updateMutation.isPending}
      onCreate={(input) => createMutation.mutateAsync(input).then(() => undefined)}
      onUpdate={(id, patch) =>
        updateMutation.mutateAsync({ id, input: patch }).then(() => undefined)
      }
    />
  );
}
