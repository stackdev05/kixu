import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DeveloperPage } from "@/features/developers/DeveloperPage";
import { GAMES_PAGE_SIZE, getDeveloper, getGames } from "@/lib/api";

export const revalidate = 300;
export const dynamicParams = true;

type Props = {
  params: { slug: string };
};

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    const developer = await getDeveloper(params.slug);
    return {
      title: `${developer.name} Games - Kixu`,
      description: `Play ${developer.gamesCount} free games by ${developer.name} on Kixu.`,
      openGraph: {
        title: `${developer.name} Games`,
        description: `Play free games by ${developer.name} on Kixu.`,
      },
    };
  } catch {
    return { title: "Developer - Kixu" };
  }
}

export default async function Page({ params }: Props) {
  const developer = await getDeveloper(params.slug).catch(() => null);
  if (!developer) notFound();

  const firstPage = await getGames({
    developerSlug: params.slug,
    sort: "popular",
    page: 1,
    limit: GAMES_PAGE_SIZE,
  }).catch(() => ({ data: [], total: 0, page: 1, limit: GAMES_PAGE_SIZE }));

  return (
    <DeveloperPage developer={developer} initialGames={firstPage.data} initialTotal={firstPage.total} />
  );
}
