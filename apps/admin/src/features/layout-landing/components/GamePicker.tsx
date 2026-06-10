import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import { listGames } from "@/features/games/api";
import { useDebouncedValue } from "@/features/classification/useDebouncedValue";
import { cn } from "@/lib/utils";

import type { LayoutGameRef } from "../types";
import { SegmentedControl } from "./SegmentedControl";

interface Props {
  value: LayoutGameRef | null;
  usedIds: Set<string>;
  onChange: (game: LayoutGameRef) => void;
}

type Sort = "popular" | "newest";
const RESULT_LIMIT = 12;

export function GamePicker({ value, usedIds, onChange }: Props) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("popular");
  const search = useDebouncedValue(query, 200);

  const { data, isFetching } = useQuery({
    queryKey: ["layout-landing", "game-search", search, sort],
    queryFn: () =>
      listGames({
        search: search || undefined,
        status: "published",
        sort: sort === "popular" ? "play_count" : "created_at",
        order: "desc",
        page: 1,
        limit: RESULT_LIMIT,
      }),
  });

  const results = data?.data ?? [];

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search games…"
          className="pl-8"
        />
      </div>

      <SegmentedControl
        value={sort}
        options={[
          { value: "popular", label: "Popular" },
          { value: "newest", label: "Newest" },
        ]}
        onChange={setSort}
      />

      {value && (
        <div className="flex items-center gap-2 rounded-md border bg-muted/40 p-2">
          {value.thumbnailUrl ? (
            <img src={value.thumbnailUrl} alt="" className="h-9 w-9 shrink-0 rounded object-cover" />
          ) : (
            <div className="h-9 w-9 shrink-0 rounded bg-muted" />
          )}
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium">{value.title}</div>
            <div className="text-xs text-muted-foreground">Selected</div>
          </div>
          <Check className="h-4 w-4 shrink-0 text-primary" />
        </div>
      )}

      {results.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          {isFetching ? "Searching…" : "No games found."}
        </p>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {results.map((game) => {
            const selected = game.id === value?.id;
            const used = usedIds.has(game.id) && !selected;
            return (
              <button
                key={game.id}
                type="button"
                disabled={used}
                onClick={() =>
                  onChange({
                    id: game.id,
                    slug: game.slug,
                    title: game.title,
                    thumbnailUrl: game.thumbnailUrl,
                    status: game.status,
                  })
                }
                title={used ? `${game.title} — already used` : game.title}
                className={cn(
                  "group relative aspect-square overflow-hidden rounded-md border text-left transition",
                  selected
                    ? "border-primary ring-2 ring-primary"
                    : "border-border hover:border-primary/60",
                  used && "cursor-not-allowed",
                )}
              >
                {game.thumbnailUrl ? (
                  <img
                    src={game.thumbnailUrl}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 bg-muted" />
                )}

                {selected && (
                  <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Check className="h-3 w-3" />
                  </span>
                )}

                {used && (
                  <span className="absolute inset-0 z-10 flex items-center justify-center bg-background/70 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Already used
                  </span>
                )}

                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-1.5 pb-1 pt-4 text-[11px] font-medium leading-tight text-white line-clamp-2">
                  {game.title}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
