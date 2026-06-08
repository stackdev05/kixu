import Image from "next/image";
import Link from "next/link";

import type { CategoryTileContent, TileSize } from "@/lib/mosaic/types";

type Props = {
  content: CategoryTileContent;
  size: TileSize;
};

const HERO_SIZE_CLASS: Record<"md" | "lg", string> = {
  md: "kixu-tile-md",
  lg: "kixu-tile-lg",
};

export function CategoryTileLg({ content, size }: Props) {
  const href = `/categories/${content.slug}`;

  if (size === "sm") {
    return (
      <Link href={href} className="kixu-catcard-wide">
        {content.thumbnail && (
          <Image
            src={content.thumbnail}
            alt={content.name}
            width={70}
            height={70}
            className="kixu-catcard-wide-image"
          />
        )}
        <span className="kixu-catcard-wide-label">{content.name} Games</span>
      </Link>
    );
  }

  return (
    <Link href={href} className={`kixu-catcard-lg ${HERO_SIZE_CLASS[size]}`}>
      {content.thumbnail && (
        <Image
          src={content.thumbnail}
          alt={content.name}
          width={120}
          height={120}
          className="kixu-catcard-lg-image"
        />
      )}
      <span className="kixu-catcard-lg-label">{content.name} Games</span>
    </Link>
  );
}
