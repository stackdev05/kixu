export type LayoutKind = "games" | "categories";

export type GameTileSize = "sm" | "md" | "lg";
export type CategoryTileSize = "sm" | "md";
export type ContentMode = "pinned" | "automatic";
export type FillStrategy = "popular" | "newest";

export interface LayoutGameRef {
  id: string;
  slug: string;
  title: string;
  thumbnailUrl: string | null;
  status: string;
}

export interface LayoutCategoryRef {
  id: string;
  slug: string;
  name: string;
  thumbnailUrl: string | null;
}

export interface GameLayoutItem {
  id: string;
  position: number;
  size: GameTileSize;
  contentMode: ContentMode;
  fillStrategy: FillStrategy;
  game: LayoutGameRef | null;
}

export interface CategoryLayoutItem {
  id: string;
  position: number;
  size: CategoryTileSize;
  contentMode: ContentMode;
  fillStrategy: FillStrategy;
  category: LayoutCategoryRef | null;
}

export type LayoutItem = GameLayoutItem | CategoryLayoutItem;

export interface UpdateGameTileInput {
  size?: GameTileSize;
  contentMode?: ContentMode;
  fillStrategy?: FillStrategy;
  gameId?: string | null;
}

export interface UpdateCategoryTileInput {
  size?: CategoryTileSize;
  contentMode?: ContentMode;
  fillStrategy?: FillStrategy;
  categoryId?: string | null;
}
