import type { Metadata } from "next";

import { GamesListing } from "@/features/games-listing/GamesListing";
import { GAMES_PAGE_SIZE, getGames } from "@/lib/api";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "New Games - Kixu",
  description: "Play the newest free games added to Kixu, updated daily.",
  openGraph: {
    title: "New Games - Kixu",
    description: "Play the newest free games added to Kixu, updated daily.",
  },
};

export default async function Page() {
  const firstPage = await getGames({ sort: "newest", page: 1, limit: GAMES_PAGE_SIZE }).catch(() => ({
    data: [],
    total: 0,
    page: 1,
    limit: GAMES_PAGE_SIZE,
  }));

  return <GamesListing title="New Games" sort="newest" initialGames={firstPage.data} initialTotal={firstPage.total} />;
}
