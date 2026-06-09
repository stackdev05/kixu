export interface CategoryRef {
  id: string;
  slug: string;
  name: string;
  thumbnail: string | null;
}

export interface CompanyRef {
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
  company: CompanyRef | null;
  createdAt: string;
}

export interface GameDetail extends GameSummary {
  instructions: string | null;
  embedUrl: string;
  width: number | null;
  height: number | null;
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

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}
