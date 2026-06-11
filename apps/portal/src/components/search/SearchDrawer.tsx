"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { GameTile } from "@/components/mosaic/GameTile";
import { useSearchDrawer } from "@/components/layout/SearchDrawerProvider";
import { Carousel, CarouselContent, CarouselItem } from "@/components/ui/carousel";
import { getCategories, getGames, search } from "@/lib/api";
import type { GameSummary } from "@/lib/types";

const MIN_QUERY_LENGTH = 2;
const DEBOUNCE_MS = 300;
const RESULT_LIMIT = 24;

type Sort = "popular" | "newest";

export function SearchDrawer() {
  const { isOpen, close } = useSearchDrawer();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [categorySlug, setCategorySlug] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>("popular");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = "hidden";
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, close]);

  useEffect(() => {
    if (isOpen) return;
    const t = setTimeout(() => {
      setQuery("");
      setDebouncedQuery("");
      setCategorySlug(null);
      setSort("popular");
    }, 250);
    return () => clearTimeout(t);
  }, [isOpen]);

  const term = debouncedQuery.trim();
  const hasQuery = term.length >= MIN_QUERY_LENGTH;

  const categoriesQuery = useQuery({
    queryKey: ["categories"],
    queryFn: getCategories,
    staleTime: 5 * 60 * 1000,
    enabled: isOpen,
  });

  const chips = (categoriesQuery.data ?? [])
    .slice()
    .sort((a, b) => b.gamesCount - a.gamesCount);

  const resultsQuery = useQuery({
    queryKey: ["search-drawer", term, categorySlug, sort, hasQuery],
    queryFn: async (): Promise<GameSummary[]> => {
      if (hasQuery) return search(term, categorySlug ?? undefined, RESULT_LIMIT);
      const res = await getGames({
        categorySlug: categorySlug ?? undefined,
        sort,
        limit: RESULT_LIMIT,
      });
      return res.data;
    },
    enabled: isOpen,
    staleTime: 60 * 1000,
  });

  const activeName = chips.find((c) => c.slug === categorySlug)?.name ?? "";
  const sortLabel = sort === "popular" ? "Popular" : "Newest";
  const heading = hasQuery
    ? categorySlug
      ? `Results in ${activeName}`
      : "Results"
    : categorySlug
      ? `${sortLabel} in ${activeName}`
      : sortLabel;

  const results = resultsQuery.data ?? [];

  return (
    <div className="kixu-search-overlay" data-open={isOpen} aria-hidden={!isOpen} onClick={close}>
      <aside
        className="kixu-search-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Search games"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="kixu-search-drawer-input-row">
          {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
          <input
            autoFocus={isOpen}
            placeholder="Search games…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="kixu-search-drawer-input"
          />
        </div>

        {chips.length > 0 && (
          <div className="kixu-search-drawer-chips-row">
            <Carousel opts={{ align: "start", dragFree: true, containScroll: "trimSnaps" }}>
              <CarouselContent className="ml-0 cursor-grab gap-2 active:cursor-grabbing">
                {chips.map((cat) => (
                  <CarouselItem key={cat.id} className="basis-auto pl-0">
                    <button
                      type="button"
                      className={`kixu-search-drawer-chip${categorySlug === cat.slug ? " is-active" : ""}`}
                      onClick={() => setCategorySlug(categorySlug === cat.slug ? null : cat.slug)}
                    >
                      {cat.name}
                    </button>
                  </CarouselItem>
                ))}
              </CarouselContent>
            </Carousel>
          </div>
        )}

        <div className="kixu-search-drawer-heading-row">
          <h2 className="kixu-search-drawer-heading">{heading}</h2>
          {!hasQuery && (
            <div className="kixu-search-drawer-sort">
              {(["popular", "newest"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  className={`kixu-search-drawer-sort-btn${sort === option ? " is-active" : ""}`}
                  onClick={() => setSort(option)}
                >
                  {option === "popular" ? "Popular" : "Newest"}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="kixu-search-drawer-results">
          {resultsQuery.isLoading ? (
            <div className="kixu-search-drawer-grid">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="kixu-search-drawer-skeleton" />
              ))}
            </div>
          ) : results.length > 0 ? (
            <div className="kixu-search-drawer-grid">
              {results.map((game) => (
                <GameTile
                  key={game.id}
                  size="sm"
                  onClick={close}
                  content={{
                    type: "game",
                    id: game.id,
                    slug: game.slug,
                    title: game.title,
                    thumbnailUrl: game.thumbnailUrl,
                    playCount: game.playCount,
                  }}
                />
              ))}
            </div>
          ) : (
            <p className="kixu-search-drawer-empty">
              {hasQuery ? `No games found for “${term}”` : "No games available"}
            </p>
          )}
        </div>
      </aside>
    </div>
  );
}
