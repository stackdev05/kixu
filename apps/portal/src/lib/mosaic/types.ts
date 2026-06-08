export type TileSize = "sm" | "md" | "lg";

export type GameTileContent = {
  type: "game";
  id: string;
  slug: string;
  title: string;
  thumbnailUrl: string | null;
  playCount: number;
};

export type CategoryTileContent = {
  type: "category";
  id: string;
  slug: string;
  name: string;
  thumbnail: string | null;
  gamesCount: number;
};

export type LayoutItem = {
  id: string;
  position: number;
  size: TileSize;
  content: GameTileContent | CategoryTileContent;
};
