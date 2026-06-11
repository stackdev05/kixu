import type { Metadata } from "next";

import { GamesListing } from "@/features/games-listing/GamesListing";
import { GAMES_PAGE_SIZE, getGames } from "@/lib/api";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Popular Games - Kixu",
  description: "Play the most popular free games on Kixu.",
  openGraph: {
    title: "Popular Games - Kixu",
    description: "Play the most popular free games on Kixu.",
  },
};

export default async function Page() {
  const firstPage = await getGames({ sort: "popular", page: 1, limit: GAMES_PAGE_SIZE }).catch(() => ({
    data: [],
    total: 0,
    page: 1,
    limit: GAMES_PAGE_SIZE,
  }));

  return (
    <GamesListing title="Popular Games" sort="popular" initialGames={firstPage.data} initialTotal={firstPage.total} />
  );
}
