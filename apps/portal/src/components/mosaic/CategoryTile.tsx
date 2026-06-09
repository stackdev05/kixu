import Image from "next/image";
import Link from "next/link";

import type { CategoryTileContent, TileSize } from "@/lib/mosaic/types";

type Props = {
  content: CategoryTileContent;
  size: TileSize;
};

export function CategoryTile({ content, size }: Props) {
  const href = `/categories/${content.slug}`;

  if (size === "sm") {
    return (
      <Link href={href} className="kixu-catcard-wide">
        <span className="kixu-catcard-wide-label">{content.name} Games</span>
        {content.thumbnail && (
          <Image
            src={content.thumbnail}
            alt={content.name}
            width={70}
            height={70}
            className="kixu-catcard-wide-image"
          />
        )}
      </Link>
    );
  }

  return (
    <Link href={href} className="kixu-catcard-lg kixu-tile-md">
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
