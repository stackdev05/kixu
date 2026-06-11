"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import { MosaicItem } from "@/components/mosaic/MosaicItem";
import { NavPillSpacer } from "@/components/mosaic/NavPillSpacer";
import { GAMES_PAGE_SIZE, getGames } from "@/lib/api";
import { autoFillSize } from "@/lib/mosaic/auto-fill-size";
import type { LayoutItem } from "@/lib/mosaic/types";
import type { CategoryDetail, CategorySummary, GameSummary, PaginatedResponse } from "@/lib/types";

import { CategoryInfoCard } from "./CategoryInfoCard";
import { CategoryTitleCard } from "./CategoryTitleCard";

const PAGE_SIZE = GAMES_PAGE_SIZE;
const MAX_PAGES = 4;
const CATEGORY_INTERVAL = 8;
const SM_TAIL = 17;

type GamesPage = PaginatedResponse<GameSummary>;

type Props = {
  category: CategoryDetail;
  initialGames: GameSummary[];
  initialTotal: number;
};

export function CategoryPage({ category, initialGames, initialTotal }: Props) {
  const triggerRef = useRef<HTMLDivElement>(null);
  const firstPage: GamesPage = { data: initialGames, total: initialTotal, page: 1, limit: PAGE_SIZE };

  const query = useInfiniteQuery({
    queryKey: ["category-games", category.slug],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      pageParam === 1
        ? Promise.resolve(firstPage)
        : getGames({ categorySlug: category.slug, sort: "popular", page: pageParam, limit: PAGE_SIZE }),
    getNextPageParam: (_lastPage, allPages) => {
      const loaded = allPages.reduce((sum, page) => sum + page.data.length, 0);
      if (loaded >= initialTotal || allPages.length >= MAX_PAGES) return undefined;
      return allPages.length + 1;
    },
    initialData: { pages: [firstPage], pageParams: [1] },
  });

  const { hasNextPage, isFetchingNextPage, fetchNextPage } = query;

  useEffect(() => {
    const node = triggerRef.current;
    if (!node || !hasNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !isFetchingNextPage) fetchNextPage();
      },
      { rootMargin: "800px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const pages = query.data?.pages ?? [firstPage];
  const games = pages.flatMap((page) => page.data);

  if (games.length === 0) {
    return (
      <>
        <div className="kixu-grid">
          <NavPillSpacer />
        </div>
        <div className="kixu-category-empty">No games in this category yet. Check back soon.</div>
      </>
    );
  }

  const layoutItems = buildLayout(games, category.relatedCategories);

  return (
    <>
      <div className="kixu-grid">
        <NavPillSpacer />
        <CategoryTitleCard category={category} />
        {layoutItems.map((item) => (
          <MosaicItem key={item.id} item={item} />
        ))}
      </div>

      <div ref={triggerRef} aria-hidden style={{ height: 1 }} />

      {isFetchingNextPage && <div className="kixu-category-loading">Loading more games…</div>}

      <CategoryInfoCard category={category} />
    </>
  );
}

function buildLayout(games: GameSummary[], related: CategorySummary[]): LayoutItem[] {
  const items: LayoutItem[] = [];
  let position = 0;
  let catIndex = 0;

  games.forEach((game, index) => {
    const forceSm = index >= games.length - SM_TAIL;
    items.push(gameItem(game, position++, forceSm));
    if ((index + 1) % CATEGORY_INTERVAL === 0 && catIndex < related.length) {
      const cat = related[catIndex++];
      if (cat) items.push(categoryItem(cat, position++));
    }
  });

  while (catIndex < related.length) {
    const cat = related[catIndex++];
    if (cat) items.push(categoryItem(cat, position++));
  }

  return items;
}

function gameItem(game: GameSummary, position: number, forceSm: boolean): LayoutItem {
  return {
    id: `game-${game.id}`,
    position,
    size: forceSm ? "sm" : autoFillSize(position),
    content: {
      type: "game",
      id: game.id,
      slug: game.slug,
      title: game.title,
      thumbnailUrl: game.thumbnailUrl,
      playCount: game.playCount,
    },
  };
}

function categoryItem(category: CategorySummary, position: number): LayoutItem {
  return {
    id: `rel-cat-${category.id}`,
    position,
    size: "sm",
    content: {
      type: "category",
      id: category.id,
      slug: category.slug,
      name: category.name,
      thumbnail: category.thumbnail,
      gamesCount: category.gamesCount,
    },
  };
}
