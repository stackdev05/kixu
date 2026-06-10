import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

import { useUpdateCategoryTile, useUpdateGameTile } from "../hooks";
import type {
  CategoryLayoutItem,
  ContentMode,
  FillStrategy,
  GameLayoutItem,
  LayoutCategoryRef,
  LayoutGameRef,
  LayoutItem,
  LayoutKind,
} from "../types";
import { CategoryPicker } from "./CategoryPicker";
import { GamePicker } from "./GamePicker";
import { SegmentedControl } from "./SegmentedControl";

interface Props {
  item: LayoutItem | null;
  kind: LayoutKind;
  usedGameIds: Set<string>;
  onClose: () => void;
  onRequestDelete: (id: string) => void;
}

const GAME_SIZES = [
  { value: "sm", label: "Small (1×1)" },
  { value: "md", label: "Medium (2×2)" },
  { value: "lg", label: "Large (3×3)" },
] as const;

const CATEGORY_SIZES = [
  { value: "sm", label: "Small (2×1)" },
  { value: "md", label: "Medium (2×2)" },
] as const;

const MODES = [
  { value: "automatic", label: "Automatic" },
  { value: "pinned", label: "Pinned" },
] as const;

const STRATEGIES = [
  { value: "popular", label: "Popular" },
  { value: "newest", label: "Newest" },
] as const;

export function EditTileSheet({ item, kind, usedGameIds, onClose, onRequestDelete }: Props) {
  const updateGame = useUpdateGameTile();
  const updateCategory = useUpdateCategoryTile();

  const [size, setSize] = useState("sm");
  const [contentMode, setContentMode] = useState<ContentMode>("automatic");
  const [fillStrategy, setFillStrategy] = useState<FillStrategy>("popular");
  const [game, setGame] = useState<LayoutGameRef | null>(null);
  const [category, setCategory] = useState<LayoutCategoryRef | null>(null);

  useEffect(() => {
    if (!item) return;
    setSize(item.size);
    setContentMode(item.contentMode);
    setFillStrategy(item.fillStrategy);
    setGame(kind === "games" ? (item as GameLayoutItem).game : null);
    setCategory(kind === "categories" ? (item as CategoryLayoutItem).category : null);
  }, [item, kind]);

  const sizeOptions = kind === "games" ? GAME_SIZES : CATEGORY_SIZES;
  const pinnedMissing = contentMode === "pinned" && (kind === "games" ? !game : !category);
  const saving = updateGame.isPending || updateCategory.isPending;

  async function handleSave() {
    if (!item || pinnedMissing) return;
    try {
      if (kind === "games") {
        await updateGame.mutateAsync({
          id: item.id,
          input: {
            size: size as GameLayoutItem["size"],
            contentMode,
            fillStrategy,
            gameId: contentMode === "pinned" ? (game?.id ?? null) : null,
          },
        });
      } else {
        await updateCategory.mutateAsync({
          id: item.id,
          input: {
            size: size as CategoryLayoutItem["size"],
            contentMode,
            fillStrategy,
            categoryId: contentMode === "pinned" ? (category?.id ?? null) : null,
          },
        });
      }
      toast.success("Tile updated");
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update tile");
    }
  }

  return (
    <Sheet open={Boolean(item)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="pr-8">
            Edit {kind === "games" ? "game" : "category"} tile
          </SheetTitle>
        </SheetHeader>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-4">
          <Section title="Size">
            <SegmentedControl
              value={size}
              options={sizeOptions.map((o) => ({ value: o.value, label: o.label }))}
              onChange={setSize}
            />
          </Section>

          <Section title="Content mode">
            <SegmentedControl
              value={contentMode}
              options={MODES.map((o) => ({ value: o.value, label: o.label }))}
              onChange={(v) => setContentMode(v as ContentMode)}
            />
          </Section>

          {contentMode === "pinned" ? (
            <Section title={kind === "games" ? "Game" : "Category"}>
              {kind === "games" ? (
                <GamePicker value={game} usedIds={usedGameIds} onChange={setGame} />
              ) : (
                <CategoryPicker value={category} onChange={setCategory} />
              )}
              {pinnedMissing && (
                <p className="text-xs text-destructive">
                  Select a {kind === "games" ? "game" : "category"} to pin.
                </p>
              )}
            </Section>
          ) : (
            <Section title="Fill strategy">
              <SegmentedControl
                value={fillStrategy}
                options={STRATEGIES.map((o) => ({ value: o.value, label: o.label }))}
                onChange={(v) => setFillStrategy(v as FillStrategy)}
              />
            </Section>
          )}
        </div>

        <SheetFooter className="flex-row justify-between">
          <Button
            variant="destructive"
            size="sm"
            onClick={() => item && onRequestDelete(item.id)}
          >
            Delete
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving || pinnedMissing}>
              {saving ? "Saving…" : "Save"}
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </h3>
      {children}
    </section>
  );
}
