import { useMemo, useState } from "react";
import { Ban, Layers, Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Category } from "@/features/categories/types";

import { useDebouncedValue } from "../useDebouncedValue";
import type { MappingsSummary } from "../types";

export type ExplorerSelection =
  | { type: "all" }
  | { type: "category"; id: string; name: string }
  | { type: "null" };

interface Props {
  categories: Category[];
  summary: MappingsSummary | undefined;
  loading: boolean;
  selected: ExplorerSelection;
  onSelect: (selection: ExplorerSelection) => void;
}

export function CategoriesPane({ categories, summary, loading, selected, onSelect }: Props) {
  const [search, setSearch] = useState("");
  const debounced = useDebouncedValue(search).trim().toLowerCase();

  const filtered = useMemo(() => {
    if (!debounced) return categories;
    return categories.filter(
      (c) => c.name.toLowerCase().includes(debounced) || c.slug.toLowerCase().includes(debounced),
    );
  }, [categories, debounced]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b p-3">
        <h3 className="text-sm font-semibold">Categories</h3>
        <span className="text-xs text-muted-foreground">{formatNumber(categories.length)}</span>
      </div>
      <div className="border-b p-2">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter categories…"
            className="pl-8"
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        <Row
          active={selected.type === "all"}
          onClick={() => onSelect({ type: "all" })}
          icon={<Layers className="h-4 w-4 text-muted-foreground" />}
          title="All"
          subtitle="Every mapping"
        />

        {loading && categories.length === 0 ? (
          <div className="space-y-1 px-1 py-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-full" />
            ))}
          </div>
        ) : (
          filtered.map((c) => (
            <Row
              key={c.id}
              active={selected.type === "category" && selected.id === c.id}
              onClick={() => onSelect({ type: "category", id: c.id, name: c.name })}
              title={c.name}
              subtitle={c.slug}
              badge={summary ? formatNumber(summary.byCategory[c.id] ?? 0) : undefined}
            />
          ))
        )}

        <Row
          active={selected.type === "null"}
          onClick={() => onSelect({ type: "null" })}
          icon={<Ban className="h-4 w-4 text-muted-foreground" />}
          title="Unmapped (null)"
          subtitle="No category fits"
          badge={summary ? formatNumber(summary.nullCount) : undefined}
        />
      </div>
    </div>
  );
}

function Row({
  active,
  onClick,
  title,
  subtitle,
  badge,
  icon,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  subtitle?: string;
  badge?: string;
  icon?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors",
        active ? "bg-accent text-accent-foreground" : "hover:bg-accent/50",
      )}
    >
      <span className="flex min-w-0 items-center gap-2">
        {icon}
        <span className="min-w-0">
          <span className="block truncate font-medium">{title}</span>
          {subtitle && <span className="block truncate text-xs text-muted-foreground">{subtitle}</span>}
        </span>
      </span>
      {badge !== undefined && (
        <Badge variant="secondary" className="shrink-0 tabular-nums">
          {badge}
        </Badge>
      )}
    </button>
  );
}
