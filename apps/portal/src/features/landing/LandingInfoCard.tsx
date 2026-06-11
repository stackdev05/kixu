import Link from "next/link";

import type { CategorySummary, GameSummary } from "@/lib/types";

type Props = {
  categories: CategorySummary[];
  popularGames: GameSummary[];
};

const FEATURED_CATEGORIES = 8;
const FEATURED_GAMES = 5;

export function LandingInfoCard({ categories, popularGames }: Props) {
  const featuredCategories = categories.slice(0, FEATURED_CATEGORIES);
  const featuredGames = popularGames.slice(0, FEATURED_GAMES);

  return (
    <div className="kixu-info-card kixu-info-card-wide">
      <div className="kixu-info-card-main">
        <p className="kixu-info-card-eyebrow">About Kixu</p>
        <h1 className="kixu-info-card-title">Free Online Games</h1>

        <p className="kixu-info-card-description">
          Kixu offers the best selection of free online games and provides the most fun experience to
          play alone or with friends. We offer instant play for all our games without downloads, login,
          popups or other distractions. Our games are playable on desktop, tablet and mobile so you can
          enjoy them at home or on the road.
        </p>

        {featuredGames.length > 0 && (
          <div className="kixu-faq">
            <h2 className="kixu-info-card-section-title">Our Game Selection</h2>
            <p className="kixu-info-card-description">
              Game developers release fun{" "}
              <Link href="/new" className="kixu-info-card-link">
                New Games
              </Link>{" "}
              on our platform on a daily basis. Our most{" "}
              <Link href="/popular" className="kixu-info-card-link">
                Popular Games
              </Link>{" "}
              include hits like{" "}
              {featuredGames.map((game, index) => (
                <span key={game.id}>
                  <Link href={`/games/${game.slug}`} className="kixu-info-card-link">
                    {game.title}
                  </Link>
                  {index < featuredGames.length - 1 && ", "}
                </span>
              ))}{" "}
              and many more.
            </p>
          </div>
        )}

        {featuredCategories.length > 0 && (
          <div className="kixu-faq">
            <h2 className="kixu-info-card-section-title">Start Playing</h2>
            <p className="kixu-info-card-description">
              Not sure what game to play? Start exploring our homepage or pick from these popular
              categories:
            </p>
            <ul className="kixu-info-card-list">
              {featuredCategories.map((category) => (
                <li key={category.id}>
                  <Link href={`/categories/${category.slug}`} className="kixu-info-card-link">
                    {category.name} Games
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="kixu-faq">
          <h2 className="kixu-info-card-section-title">What is Kixu?</h2>
          <p className="kixu-info-card-description">
            Kixu is a free online games platform. Our mission is to become the ultimate online
            playground. Play anywhere, anytime — we bring the best free games to your browser with zero
            friction.
          </p>
        </div>
      </div>
    </div>
  );
}
