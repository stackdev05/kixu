import type { Metadata } from "next";

import { PortalHeader } from "@/components/layout/PortalHeader";
import { Mosaic } from "@/components/mosaic/Mosaic";
import { LandingInfoCard } from "@/features/landing/LandingInfoCard";
import { getLandingLayout } from "@/lib/api";
import type { LayoutItem } from "@/lib/mosaic/types";
import type {
  CategoryLayoutItem,
  CategorySummary,
  GameLayoutItem,
  GameSummary,
} from "@/lib/types";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Kixu - Free Online Games",
  description: "Play free games on Kixu. New games added daily.",
  openGraph: {
    title: "Kixu - Free Online Games",
    description: "Play free games on Kixu. New games added daily.",
  },
};

export default async function LandingPage() {
  const layout = await getLandingLayout().catch(() => null);
  const gameItems = (layout?.games ?? []).map(toGameItem).filter((item): item is LayoutItem => item !== null);
  const categoryItems = (layout?.categories ?? [])
    .map(toCategoryItem)
    .filter((item): item is LayoutItem => item !== null);

  const popularGames = (layout?.games ?? [])
    .map((item) => item.game)
    .filter((game): game is GameSummary => game !== null);
  const categories = (layout?.categories ?? [])
    .map((item) => item.category)
    .filter((category): category is CategorySummary => category !== null);

  return (
    <>
      <PortalHeader />
      <Mosaic items={gameItems} />
      {categoryItems.length > 0 && (
        <Mosaic items={categoryItems} showHeaderSpacer={false} className="kixu-grid-categories" />
      )}
      <LandingInfoCard categories={categories} popularGames={popularGames} />
    </>
  );
}

function toGameItem(item: GameLayoutItem): LayoutItem | null {
  if (!item.game) return null;
  return {
    id: item.id,
    position: item.position,
    size: item.size,
    content: {
      type: "game",
      id: item.game.id,
      slug: item.game.slug,
      title: item.game.title,
      thumbnailUrl: item.game.thumbnailUrl,
      playCount: item.game.playCount,
    },
  };
}

function toCategoryItem(item: CategoryLayoutItem): LayoutItem | null {
  if (!item.category) return null;
  return {
    id: item.id,
    position: item.position,
    size: item.size,
    content: {
      type: "category",
      id: item.category.id,
      slug: item.category.slug,
      name: item.category.name,
      thumbnail: item.category.thumbnail,
      gamesCount: item.category.gamesCount,
    },
  };
}
