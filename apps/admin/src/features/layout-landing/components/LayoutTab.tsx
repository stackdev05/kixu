import { useEffect, useMemo, useState, type CSSProperties } from "react";
import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { useUnsavedChangesWarning } from "@/lib/useUnsavedChangesWarning";

import {
  useCategoryLayout,
  useDeleteCategoryTile,
  useDeleteGameTile,
  useGameLayout,
  useReorderCategoryTiles,
  useReorderGameTiles,
} from "../hooks";
import type { GameLayoutItem, LayoutItem, LayoutKind } from "../types";
import { AddTileButton } from "./AddTileButton";
import { EditTileSheet } from "./EditTileSheet";
import { SortableTile, TileDragPreview } from "./SortableTile";
import { defaultColumnsForViewport, ViewportSimulator } from "./ViewportSimulator";

interface Props {
  kind: LayoutKind;
}

export function LayoutTab({ kind }: Props) {
  const isGames = kind === "games";
  const gameQuery = useGameLayout(isGames);
  const categoryQuery = useCategoryLayout(!isGames);
  const query = isGames ? gameQuery : categoryQuery;
  const serverItems = useMemo<LayoutItem[]>(() => query.data ?? [], [query.data]);

  const reorderGames = useReorderGameTiles();
  const reorderCategories = useReorderCategoryTiles();
  const deleteGame = useDeleteGameTile();
  const deleteCategory = useDeleteCategoryTile();

  const [items, setItems] = useState<LayoutItem[]>([]);
  const [dirty, setDirty] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [columns, setColumns] = useState(() =>
    defaultColumnsForViewport(typeof window === "undefined" ? 1280 : window.innerWidth),
  );

  useEffect(() => {
    if (!query.data) return;
    setItems((prev) => {
      if (!dirty) return serverItems;
      const byId = new Map(serverItems.map((item) => [item.id, item]));
      const ordered: LayoutItem[] = [];
      for (const item of prev) {
        const updated = byId.get(item.id);
        if (updated) ordered.push(updated);
      }
      const seen = new Set(ordered.map((item) => item.id));
      for (const item of serverItems) if (!seen.has(item.id)) ordered.push(item);
      return ordered;
    });
  }, [serverItems, query.data, dirty]);

  const blocker = useUnsavedChangesWarning(dirty);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  function handleDragOver(event: DragOverEvent) {
    setOverId(event.over ? String(event.over.id) : null);
  }

  function resetDrag() {
    setActiveId(null);
    setOverId(null);
  }

  function handleDragEnd(event: DragEndEvent) {
    resetDrag();
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setItems((prev) => {
      const oldIndex = prev.findIndex((item) => item.id === active.id);
      const newIndex = prev.findIndex((item) => item.id === over.id);
      if (oldIndex === -1 || newIndex === -1) return prev;
      return arrayMove(prev, oldIndex, newIndex);
    });
    setDirty(true);
  }

  async function handleSaveOrder() {
    const orderedIds = items.map((item) => item.id);
    try {
      if (isGames) await reorderGames.mutateAsync(orderedIds);
      else await reorderCategories.mutateAsync(orderedIds);
      setDirty(false);
      toast.success("Order saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save order");
    }
  }

  function handleCancel() {
    setItems(serverItems);
    setDirty(false);
  }

  async function handleConfirmDelete() {
    if (!deletingId) return;
    try {
      if (isGames) await deleteGame.mutateAsync(deletingId);
      else await deleteCategory.mutateAsync(deletingId);
      setItems((prev) => prev.filter((item) => item.id !== deletingId));
      if (editingId === deletingId) setEditingId(null);
      setDeletingId(null);
      toast.success("Tile deleted");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete tile");
    }
  }

  if (query.isLoading) {
    return <div className="py-12 text-center text-sm text-muted-foreground">Loading layout…</div>;
  }

  const editingItem = items.find((item) => item.id === editingId) ?? null;
  const activeItem = items.find((item) => item.id === activeId) ?? null;
  const reordering = reorderGames.isPending || reorderCategories.isPending;

  const usedGameIds = new Set<string>();
  if (isGames) {
    for (const item of items) {
      const game = (item as GameLayoutItem).game;
      if (item.contentMode === "pinned" && game) usedGameIds.add(game.id);
    }
  }

  return (
    <div className={dirty ? "space-y-4 pb-20" : "space-y-4"}>
      <div className="flex justify-center">
        <ViewportSimulator columns={columns} onColumnsChange={setColumns} />
      </div>

      <div className="lp-preview overflow-x-auto">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
          onDragCancel={resetDrag}
        >
          <SortableContext items={items.map((item) => item.id)} strategy={rectSortingStrategy}>
            <div className="lp-grid" style={{ "--lp-cols": columns } as CSSProperties}>
              {kind === "games" && (
                <div className="lp-tile lp-tile--header" title="Site header — reserved on the landing page">
                  Header
                </div>
              )}
              {items.map((item, index) => (
                <SortableTile
                  key={item.id}
                  item={item}
                  kind={kind}
                  columns={columns}
                  index={index}
                  isOver={overId === item.id && activeId !== null && overId !== activeId}
                  onEdit={() => setEditingId(item.id)}
                  onDelete={() => setDeletingId(item.id)}
                />
              ))}
              <AddTileButton kind={kind} />
            </div>
          </SortableContext>
          <DragOverlay>
            {activeItem && <TileDragPreview item={activeItem} kind={kind} columns={columns} />}
          </DragOverlay>
        </DndContext>
      </div>

      {dirty && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 px-6 py-3 shadow-lg backdrop-blur md:pl-[15rem]">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
            <span className="text-sm font-medium">
              <b className="text-amber-600 dark:text-amber-400">Unsaved</b> order changes
            </span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={handleCancel} disabled={reordering}>
                Cancel
              </Button>
              <Button size="sm" onClick={handleSaveOrder} disabled={reordering}>
                {reordering ? "Saving…" : "Save order"}
              </Button>
            </div>
          </div>
        </div>
      )}

      <EditTileSheet
        item={editingItem}
        kind={kind}
        usedGameIds={usedGameIds}
        onClose={() => setEditingId(null)}
        onRequestDelete={(id) => {
          setEditingId(null);
          setDeletingId(id);
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingId)}
        onOpenChange={(open) => !open && setDeletingId(null)}
        title="Delete this tile?"
        body="This removes the tile from the landing layout. This cannot be undone."
        confirmLabel="Delete"
        variant="destructive"
        loading={deleteGame.isPending || deleteCategory.isPending}
        onConfirm={handleConfirmDelete}
      />

      <ConfirmDialog
        open={blocker.isBlocked}
        onOpenChange={(open) => !open && blocker.reset()}
        title="Discard unsaved changes?"
        body="You have unsaved order changes. Leave without saving?"
        confirmLabel="Leave"
        variant="destructive"
        onConfirm={blocker.proceed}
      />
    </div>
  );
}
