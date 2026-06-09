import Image from "next/image";
import Link from "next/link";

import type { CategoryDetail } from "@/lib/types";

type Props = {
  category: CategoryDetail;
};

export function CategoryInfoCard({ category }: Props) {
  const faqs = buildFaqs(category);

  return (
    <div className="kixu-info-card">
      <div className="kixu-info-card-main">
        <nav className="kixu-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Kixu</Link>
          <span className="kixu-breadcrumb-sep">/</span>
          <span className="kixu-breadcrumb-current">{category.name} Games</span>
        </nav>

        <h1 className="kixu-info-card-title">{category.name} Games</h1>
        <p className="kixu-info-card-byline">{category.gamesCount} games to play</p>

        <p className="kixu-info-card-description">
          Play the best free {category.name.toLowerCase()} games on Kixu — instantly in your browser,
          no downloads or installs.
        </p>

        {faqs.map((faq) => (
          <div key={faq.question} className="kixu-faq">
            <h2 className="kixu-info-card-section-title">{faq.question}</h2>
            <p className="kixu-info-card-description">{faq.answer}</p>
          </div>
        ))}

        {category.relatedCategories.length > 0 && (
          <div className="kixu-info-card-tags">
            {category.relatedCategories.map((related) => (
              <Link
                key={related.id}
                href={`/categories/${related.slug}`}
                className="kixu-tag-pill"
              >
                {related.name} Games
              </Link>
            ))}
          </div>
        )}
      </div>

      {category.thumbnail && (
        <div className="kixu-shine kixu-info-card-thumb">
          <Image src={category.thumbnail} alt={category.name} width={320} height={320} />
        </div>
      )}
    </div>
  );
}

function buildFaqs(category: CategoryDetail): Array<{ question: string; answer: string }> {
  const name = category.name;
  const lower = name.toLowerCase();
  return [
    {
      question: `What are ${name} games?`,
      answer: `${name} games are a popular category of free online games you can play instantly on Kixu, right in your browser.`,
    },
    {
      question: `How many ${name} games can I play?`,
      answer: `There are ${category.gamesCount} ${lower} games on Kixu, with more added regularly.`,
    },
    {
      question: `Are ${name} games free?`,
      answer: `Yes — every ${lower} game on Kixu is free to play, with no download or installation required.`,
    },
  ];
}
