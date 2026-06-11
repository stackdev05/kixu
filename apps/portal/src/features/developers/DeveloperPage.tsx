"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useEffect, useRef } from "react";

import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { GameTile } from "@/components/mosaic/GameTile";
import { GAMES_PAGE_SIZE, getGames } from "@/lib/api";
import type { DeveloperDetail, GameSummary, PaginatedResponse } from "@/lib/types";

const PAGE_SIZE = GAMES_PAGE_SIZE;
const MAX_PAGES = 2;

type GamesPage = PaginatedResponse<GameSummary>;

type Props = {
  developer: DeveloperDetail;
  initialGames: GameSummary[];
  initialTotal: number;
};

export function DeveloperPage({ developer, initialGames, initialTotal }: Props) {
  const triggerRef = useRef<HTMLDivElement>(null);
  const firstPage: GamesPage = { data: initialGames, total: initialTotal, page: 1, limit: PAGE_SIZE };

  const query = useInfiniteQuery({
    queryKey: ["developer-games", developer.slug],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      pageParam === 1
        ? Promise.resolve(firstPage)
        : getGames({ developerSlug: developer.slug, sort: "popular", page: pageParam, limit: PAGE_SIZE }),
    getNextPageParam: (_lastPage, allPages) => {
      const loaded = allPages.reduce((sum, page) => sum + page.data.length, 0);
      if (loaded >= initialTotal) return undefined;
      return allPages.length + 1;
    },
    initialData: { pages: [firstPage], pageParams: [1] },
  });

  const { hasNextPage, isFetchingNextPage, fetchNextPage } = query;

  const pages = query.data?.pages ?? [firstPage];
  const games = pages.flatMap((page) => page.data);
  const canAutoLoad = Boolean(hasNextPage) && pages.length < MAX_PAGES;
  const showLoadMore = Boolean(hasNextPage) && !canAutoLoad;

  useEffect(() => {
    const node = triggerRef.current;
    if (!node || !canAutoLoad) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !isFetchingNextPage) fetchNextPage();
      },
      { rootMargin: "800px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [canAutoLoad, isFetchingNextPage, fetchNextPage]);

  function handleLoadMore() {
    if (!isFetchingNextPage) fetchNextPage();
  }

  return (
    <div className="kixu-dev-detail">
      <Breadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "Developers", href: "/developers" },
          { label: developer.name },
        ]}
      />

      <h1 className="kixu-dev-index-title">Games by {developer.name}</h1>
      <p className="kixu-dev-index-count">
        {developer.gamesCount} {developer.gamesCount === 1 ? "game" : "games"}
      </p>

      {games.length === 0 ? (
        <div className="kixu-category-empty">No games from this developer yet.</div>
      ) : (
        <div className="kixu-dev-games">
          {games.map((game) => (
            <GameTile
              key={game.id}
              size="sm"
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
      )}

      <div ref={triggerRef} aria-hidden style={{ height: 1 }} />

      {canAutoLoad && isFetchingNextPage && (
        <div className="kixu-category-loading">Loading more games…</div>
      )}

      {showLoadMore && (
        <div className="kixu-load-more-wrap">
          <button
            type="button"
            className="kixu-load-more"
            onClick={handleLoadMore}
            disabled={isFetchingNextPage}
          >
            {isFetchingNextPage ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading More
              </>
            ) : (
              "Load more games"
            )}
          </button>
        </div>
      )}
    </div>
  );
}
