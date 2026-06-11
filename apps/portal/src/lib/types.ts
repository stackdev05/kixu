export interface CategoryRef {
  id: string;
  slug: string;
  name: string;
  thumbnail: string | null;
}

export interface DeveloperRef {
  id: string;
  slug: string;
  name: string;
}

export interface GameSummary {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  thumbnailUrl: string | null;
  playCount: number;
  mobilePlatforms: string[];
  desktopCompatible: boolean;
  orientation: string | null;
  primaryCategory: CategoryRef | null;
  secondaryCategories: CategoryRef[];
  developer: DeveloperRef | null;
  createdAt: string;
}

export type GameProvider = "gamepix" | "gamedistribution" | "gamemonetize" | "manual";

export interface GameDetail extends GameSummary {
  instructions: string | null;
  embedUrl: string;
  width: number | null;
  height: number | null;
  provider: GameProvider;
}

export interface CategorySummary {
  id: string;
  slug: string;
  name: string;
  thumbnail: string | null;
  gamesCount: number;
}

export interface CategoryDetail extends CategorySummary {
  relatedCategories: CategorySummary[];
}

export interface DeveloperSummary {
  id: string;
  slug: string;
  name: string;
  gamesCount: number;
}

export type DeveloperDetail = DeveloperSummary;

export interface GameLayoutItem {
  id: string;
  position: number;
  size: "sm" | "md" | "lg";
  game: GameSummary | null;
}

export interface CategoryLayoutItem {
  id: string;
  position: number;
  size: "sm" | "md";
  category: CategorySummary | null;
}

export interface LandingLayoutResponse {
  games: GameLayoutItem[];
  categories: CategoryLayoutItem[];
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}
