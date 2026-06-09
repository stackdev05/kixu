import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PortalHeader } from "@/components/layout/PortalHeader";
import { GameDetailPage } from "@/features/game-detail/GameDetailPage";
import { getGame, getGames } from "@/lib/api";

export const revalidate = 300;
export const dynamicParams = true;

const RECOMMENDATIONS_LIMIT = 50;

type Props = {
  params: { slug: string };
};

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    const game = await getGame(params.slug);
    return {
      title: `${game.title} - Kixu`,
      description: game.description ?? "Play free games on Kixu.",
      openGraph: {
        title: game.title,
        description: game.description ?? "",
        images: game.thumbnailUrl ? [game.thumbnailUrl] : [],
      },
    };
  } catch {
    return { title: "Game - Kixu" };
  }
}

export default async function Page({ params }: Props) {
  const game = await getGame(params.slug).catch(() => null);
  if (!game) notFound();

  const recommendationsRes = await getGames({
    categorySlug: game.primaryCategory?.slug,
    sort: "popular",
    limit: RECOMMENDATIONS_LIMIT,
  }).catch(() => ({ data: [] }));

  const recommendations = recommendationsRes.data.filter((g) => g.id !== game.id);

  return (
    <>
      <PortalHeader />
      <GameDetailPage game={game} recommendations={recommendations} />
    </>
  );
}
