import { useCallback, useEffect, useState } from "react";

import type { GameSortKey } from "./types";

export type ColumnId =
  | "status"
  | "provider"
  | "providerGameId"
  | "developer"
  | "dimension"
  | "reviewedAt"
  | "updatedAt"
  | "categories"
  | "tags"
  | "plays"
  | "createdAt";

export interface ColumnDef {
  id: ColumnId;
  label: string;
  defaultVisible: boolean;
  width?: string;
  align?: "right";
  sortKey?: GameSortKey;
}

export const COLUMN_DEFS: ColumnDef[] = [
  { id: "status",         label: "Status",     defaultVisible: true,  width: "w-24" },
  { id: "provider",       label: "Provider",   defaultVisible: true,  width: "w-36" },
  { id: "providerGameId", label: "Game ID",    defaultVisible: false,  width: "w-36" },
  { id: "developer",        label: "Developer",    defaultVisible: true,  width: "w-36" },
  { id: "dimension",      label: "Dimension",  defaultVisible: true,  width: "w-28", align: "right" },
  { id: "categories",     label: "Categories", defaultVisible: true,  width: "w-56" },
  { id: "tags",           label: "Tags",       defaultVisible: true,  width: "w-56" },
  { id: "plays",          label: "Plays",      defaultVisible: true, width: "w-24", align: "right", sortKey: "play_count" },
  { id: "reviewedAt",     label: "Reviewed",   defaultVisible: false,  width: "w-36", align: "right" },
  { id: "updatedAt",      label: "Updated",    defaultVisible: true,  width: "w-36", align: "right", sortKey: "updated_at" },
  { id: "createdAt",      label: "Created",    defaultVisible: false, width: "w-36", align: "right", sortKey: "created_at" },
];

const ALL_COLUMN_IDS = COLUMN_DEFS.map((c) => c.id);
const DEFAULT_VISIBLE = new Set<ColumnId>(
  COLUMN_DEFS.filter((c) => c.defaultVisible).map((c) => c.id),
);
const STORAGE_KEY = "games-table-visible-columns";

function load(): Set<ColumnId> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as string[];
      const valid = parsed.filter((id): id is ColumnId =>
        ALL_COLUMN_IDS.includes(id as ColumnId),
      );
      if (valid.length > 0) return new Set(valid);
    }
  } catch (_) {}
  return new Set(DEFAULT_VISIBLE);
}

function save(cols: Set<ColumnId>): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...cols]));
  } catch (_) {}
}

export interface ColumnVisibility {
  visibleColumns: Set<ColumnId>;
  toggleColumn: (id: ColumnId, checked: boolean) => void;
}

export function useColumnVisibility(): ColumnVisibility {
  const [visibleColumns, setVisibleColumns] = useState<Set<ColumnId>>(load);

  useEffect(() => {
    setVisibleColumns(load());
  }, []);

  const toggleColumn = useCallback((id: ColumnId, checked: boolean) => {
    setVisibleColumns((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      save(next);
      return next;
    });
  }, []);

  return { visibleColumns, toggleColumn };
}
