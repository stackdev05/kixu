import { Plus } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";

import { useAddCategoryTile, useAddGameTile } from "../hooks";
import type { LayoutKind } from "../types";

interface Props {
  kind: LayoutKind;
}

export function AddTileButton({ kind }: Props) {
  const addGame = useAddGameTile();
  const addCategory = useAddCategoryTile();
  const pending = addGame.isPending || addCategory.isPending;

  async function handleAdd() {
    try {
      if (kind === "games") await addGame.mutateAsync();
      else await addCategory.mutateAsync();
      toast.success("Tile added");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add tile");
    }
  }

  return (
    <button
      type="button"
      onClick={handleAdd}
      disabled={pending}
      title={`Add ${kind === "games" ? "game" : "category"} tile`}
      className={cn("lp-tile lp-tile--add", kind === "categories" && "lp-tile--wide")}
    >
      <Plus className="h-7 w-7" />
    </button>
  );
}
