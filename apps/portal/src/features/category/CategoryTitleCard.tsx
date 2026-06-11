import type { CategorySummary } from "@/lib/types";

type Props = {
  category: CategorySummary;
};

export function CategoryTitleCard({ category }: Props) {
  return (
    <div className="kixu-grid-title-card">
      <h1 className="kixu-grid-title-card-name">{category.name} Games</h1>
      <p className="kixu-grid-title-card-count">{category.gamesCount} games</p>
    </div>
  );
}
