import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PortalHeader } from "@/components/layout/PortalHeader";
import { CategoryPage } from "@/features/category/CategoryPage";
import { GAMES_PAGE_SIZE, getCategory, getGames } from "@/lib/api";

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
    const category = await getCategory(params.slug);
    return {
      title: `${category.name} Games - Kixu`,
      description: `Play free ${category.name.toLowerCase()} games on Kixu. ${category.gamesCount} games to play instantly.`,
      openGraph: {
        title: `${category.name} Games`,
        description: `Play free ${category.name.toLowerCase()} games on Kixu.`,
        images: category.thumbnail ? [category.thumbnail] : [],
      },
    };
  } catch {
    return { title: "Category - Kixu" };
  }
}

export default async function Page({ params }: Props) {
  const category = await getCategory(params.slug).catch(() => null);
  if (!category) notFound();

  const firstPage = await getGames({
    categorySlug: params.slug,
    sort: "popular",
    page: 1,
    limit: GAMES_PAGE_SIZE,
  }).catch(() => ({ data: [], total: 0, page: 1, limit: GAMES_PAGE_SIZE }));

  return (
    <>
      <PortalHeader />
      <CategoryPage category={category} initialGames={firstPage.data} initialTotal={firstPage.total} />
    </>
  );
}
