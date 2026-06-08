import { Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import type { CategoryRef, GameDetail } from "@/lib/types";

type Props = {
  game: GameDetail;
  similarCategories: CategoryRef[];
};

export function GameInfoCard({ game, similarCategories }: Props) {
  const faqs = buildFaqs(game);
  const ownCategories = [
    ...(game.primaryCategory ? [game.primaryCategory] : []),
    ...game.secondaryCategories,
  ];
  const ownIds = new Set(ownCategories.map((c) => c.id));
  const relatedCategories = similarCategories.filter((c) => !ownIds.has(c.id)).slice(0, 4);
  const tags = [...ownCategories, ...relatedCategories];

  return (
    <div className="kixu-game-info-card">
      <div className="kixu-game-info-card-main">
        <nav className="kixu-game-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Kixu</Link>
          {game.primaryCategory && (
            <>
              <span className="kixu-game-breadcrumb-sep">/</span>
              <Link href={`/categories/${game.primaryCategory.slug}`}>{game.primaryCategory.name}</Link>
            </>
          )}
          <span className="kixu-game-breadcrumb-sep">/</span>
          <span className="kixu-game-breadcrumb-current">{game.title}</span>
        </nav>

        <h1 className="kixu-game-info-card-title">{game.title}</h1>
        {game.company && <p className="kixu-game-info-card-byline">by {game.company.name}</p>}

        <div className="kixu-game-info-card-rating">
          <Star size={16} fill="currentColor" />
          <span>{formatPlayCount(game.playCount)} plays</span>
        </div>

        {game.description && <p className="kixu-game-info-card-description">{game.description}</p>}

        {faqs.map((faq) => (
          <div key={faq.question} className="kixu-game-faq">
            <h2 className="kixu-game-info-card-section-title">{faq.question}</h2>
            <p className="kixu-game-info-card-description">{faq.answer}</p>
          </div>
        ))}

        {tags.length > 0 && (
          <div className="kixu-game-info-card-tags">
            {tags.map((tag) => (
              <Link key={tag.id} href={`/categories/${tag.slug}`} className="kixu-tag-pill">
                {tag.name} Games
              </Link>
            ))}
            {game.company && <span className="kixu-tag-pill">{game.company.name}</span>}
          </div>
        )}
      </div>

      {game.thumbnailUrl && (
        <div className="kixu-shine kixu-game-info-card-thumb">
          <Image src={game.thumbnailUrl} alt={game.title} width={320} height={320} />
        </div>
      )}
    </div>
  );
}

function buildFaqs(game: GameDetail): Array<{ question: string; answer: string }> {
  const faqs: Array<{ question: string; answer: string }> = [];
  if (game.instructions) {
    faqs.push({ question: `How to play ${game.title}?`, answer: game.instructions });
  }
  if (game.company) {
    faqs.push({
      question: `Who made ${game.title}?`,
      answer: `${game.title} is created by ${game.company.name}.`,
    });
  }
  faqs.push({
    question: `How can I play ${game.title} for free?`,
    answer: `You can play ${game.title} for free on Kixu.`,
  });
  faqs.push({
    question: `Can I play ${game.title} on mobile and desktop?`,
    answer: deviceAnswer(game),
  });
  return faqs;
}

function deviceAnswer(game: GameDetail): string {
  const mobile = game.mobilePlatforms.length > 0;
  if (game.desktopCompatible && mobile) {
    return `${game.title} can be played on your computer and mobile devices such as phones and tablets.`;
  }
  if (game.desktopCompatible) return `${game.title} can be played on your computer.`;
  if (mobile) return `${game.title} can be played on mobile devices such as phones and tablets.`;
  return `${game.title} can be played in your browser.`;
}

function formatPlayCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}
