import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

import { cn } from "@/lib/utils";

interface Props<K extends string = string> {
  label: string;
  sortKey: K;
  activeSort: string;
  order: "asc" | "desc";
  onToggle: (key: K) => void;
  align?: "right";
}

export function SortableHeader<K extends string = string>({ label, sortKey, activeSort, order, onToggle, align }: Props<K>) {
  const isActive = activeSort === sortKey;
  const Icon = isActive ? (order === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;
  return (
    <button
      type="button"
      onClick={() => onToggle(sortKey)}
      className={cn(
        "inline-flex items-center gap-1 text-xs font-medium uppercase tracking-wide text-muted-foreground hover:text-foreground",
        isActive && "text-foreground",
        align === "right" && "ml-auto",
      )}
    >
      {label}
      <Icon className="h-3 w-3" />
    </button>
  );
}
