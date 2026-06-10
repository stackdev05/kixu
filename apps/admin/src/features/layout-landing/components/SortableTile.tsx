import { useSortable } from "@dnd-kit/sortable";
import { GripVertical, Pin, RefreshCw, Trash2 } from "lucide-react";
import type { CSSProperties } from "react";

import { cn } from "@/lib/utils";

import type { CategoryLayoutItem, GameLayoutItem, LayoutItem, LayoutKind } from "../types";

const CELL = 72;
const GAP = 10;

const SIZE_CLASS: Record<string, string> = {
  "games:sm": "",
  "games:md": "lp-tile--md",
  "games:lg": "lp-tile--lg",
  "categories:sm": "lp-tile--wide",
  "categories:md": "lp-tile--md",
};

interface Props {
  item: LayoutItem;
  kind: LayoutKind;
  columns: number;
  index: number;
  isOver: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

export function SortableTile({ item, kind, columns, index, isOver, onEdit, onDelete }: Props) {
  const { attributes, listeners, setNodeRef, isDragging } = useSortable({ id: item.id });

  const layout = getTileLayout(item, kind, columns);

  // No sortable transform: with variable-span tiles in a dense grid the shift
  // animation mis-computes and looks chaotic. The DragOverlay shows the dragged
  // tile; the grid simply re-renders in the new order on drop.
  const style: CSSProperties = {
    opacity: isDragging ? 0.35 : undefined,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn("lp-tile group", layout.className, isOver && "lp-tile--target")}
      onClick={onEdit}
    >
      <TileVisual item={item} kind={kind} layout={layout} />

      <button
        type="button"
        {...attributes}
        {...listeners}
        onClick={(e) => e.stopPropagation()}
        aria-label="Drag to reorder"
        className="lp-tile-action left-1.5 cursor-grab opacity-0 group-hover:opacity-100"
      >
        <GripVertical className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
        }}
        aria-label="Delete tile"
        className="lp-tile-action right-1.5 opacity-0 hover:bg-destructive hover:text-destructive-foreground group-hover:opacity-100"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>

      <span className="lp-tile-pos">{index + 1}</span>
    </div>
  );
}

export function TileDragPreview({
  item,
  kind,
  columns,
}: {
  item: LayoutItem;
  kind: LayoutKind;
  columns: number;
}) {
  const layout = getTileLayout(item, kind, columns);
  const style: CSSProperties = {
    width: spanPx(layout.cols),
    height: spanPx(layout.rows),
  };
  return (
    <div className={cn("lp-tile lp-tile-dragging", layout.className)} style={style}>
      <TileVisual item={item} kind={kind} layout={layout} />
    </div>
  );
}

interface TileLayout {
  className: string;
  cols: number;
  rows: number;
  wideLayout: boolean;
  pinned: boolean;
}

function getTileLayout(item: LayoutItem, kind: LayoutKind, columns: number): TileLayout {
  const isCategory = kind === "categories";
  // Categories collapse to full-row bars at the 3-column breakpoint, mirroring the portal.
  const fullRow = isCategory && columns === 3;
  const sizeClass = fullRow ? "lp-tile--row" : (SIZE_CLASS[`${kind}:${item.size}`] ?? "");
  const wideLayout = fullRow || item.size === "sm";

  const { cols, rows } = tileSpan(kind, item.size, fullRow, columns);

  return {
    className: cn(
      sizeClass,
      isCategory && (wideLayout ? "lp-cat lp-cat--wide" : "lp-cat lp-cat--square"),
    ),
    cols,
    rows,
    wideLayout,
    pinned: item.contentMode === "pinned",
  };
}

function tileSpan(
  kind: LayoutKind,
  size: LayoutItem["size"],
  fullRow: boolean,
  columns: number,
): { cols: number; rows: number } {
  if (fullRow) return { cols: columns, rows: 1 };
  if (kind === "categories") return size === "sm" ? { cols: 2, rows: 1 } : { cols: 2, rows: 2 };
  if (size === "lg") return { cols: 3, rows: 3 };
  if (size === "md") return { cols: 2, rows: 2 };
  return { cols: 1, rows: 1 };
}

function spanPx(span: number): number {
  return span * CELL + (span - 1) * GAP;
}

function TileVisual({
  item,
  kind,
  layout,
}: {
  item: LayoutItem;
  kind: LayoutKind;
  layout: TileLayout;
}) {
  const content = resolveContent(item, kind);
  return (
    <>
      {kind === "categories" ? (
        <CategoryBody
          size={layout.wideLayout ? "sm" : "md"}
          label={content.label}
          thumbnailUrl={content.thumbnailUrl}
        />
      ) : content.thumbnailUrl ? (
        <img src={content.thumbnailUrl} alt="" className="lp-tile-img" />
      ) : (
        <div className="lp-tile-placeholder">
          {layout.pinned ? content.label : <span className="capitalize">{item.fillStrategy}</span>}
        </div>
      )}

      <div className="lp-tile-badges">
        <span className="lp-tile-badge" title={layout.pinned ? "Pinned" : "Automatic"}>
          {layout.pinned ? <Pin className="h-3 w-3" /> : <RefreshCw className="h-3 w-3" />}
        </span>
      </div>
    </>
  );
}

function CategoryBody({
  size,
  label,
  thumbnailUrl,
}: {
  size: "sm" | "md";
  label: string;
  thumbnailUrl: string | null;
}) {
  const thumb = thumbnailUrl ? (
    <img src={thumbnailUrl} alt="" className="lp-cat-img" />
  ) : (
    <div className="lp-cat-img lp-cat-img--empty" />
  );
  const name = <span className="lp-cat-name">{label}</span>;

  return size === "sm" ? (
    <>
      {name}
      {thumb}
    </>
  ) : (
    <>
      {thumb}
      {name}
    </>
  );
}

function resolveContent(
  item: LayoutItem,
  kind: LayoutKind,
): { label: string; thumbnailUrl: string | null } {
  if (kind === "games") {
    const game = (item as GameLayoutItem).game;
    if (game) return { label: game.title, thumbnailUrl: game.thumbnailUrl };
  } else {
    const category = (item as CategoryLayoutItem).category;
    if (category) return { label: category.name, thumbnailUrl: category.thumbnailUrl };
  }
  return {
    label: item.contentMode === "pinned" ? "Unset" : `Auto · ${item.fillStrategy}`,
    thumbnailUrl: null,
  };
}
