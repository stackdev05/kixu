"use client";

import Image from "next/image";
import Link from "next/link";

import type { GameTileContent, TileSize } from "@/lib/mosaic/types";
import { usePreviewVideo } from "@/lib/use-preview-video";

type Props = {
  content: GameTileContent;
  size: TileSize;
  onClick?: () => void;
};

const SIZE_CLASS: Record<TileSize, string> = {
  sm: "",
  md: "kixu-tile-md",
  lg: "kixu-tile-lg",
};

const IMAGE_SIZES: Record<TileSize, string> = {
  sm: "(min-width: 768px) 110px, 33vw",
  md: "220px",
  lg: "330px",
};

export function GameTile({ content, size, onClick }: Props) {
  const preview = usePreviewVideo({ slug: content.slug, thumbnailUrl: content.thumbnailUrl });

  return (
    <Link
      href={`/games/${content.slug}`}
      className={`kixu-tile ${SIZE_CLASS[size]}`}
      onClick={onClick}
      {...preview.containerHandlers}
    >
      {content.thumbnailUrl ? (
        <Image
          src={content.thumbnailUrl}
          alt={content.title}
          fill
          sizes={IMAGE_SIZES[size]}
          quality={size === "lg" ? 85 : 75}
          className="object-cover"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-secondary text-xs text-muted-foreground">
          {content.title.slice(0, 2)}
        </div>
      )}
      {preview.shouldRender && (
        <video
          ref={preview.videoRef}
          {...preview.videoProps}
          className={`kixu-tile-video${preview.isReady ? " is-ready" : ""}`}
        />
      )}
      <span className="kixu-tile-title">{content.title}</span>
    </Link>
  );
}
