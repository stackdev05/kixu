export type GameStatus = "draft" | "published" | "rejected";
export type GameProvider =
  | "gamepix"
  | "gamedistribution"
  | "gamemonetize"
  | "manual";
export type GameSortKey =
  | "created_at"
  | "updated_at"
  | "play_count"
  | "quality_score";
export type SortOrder = "asc" | "desc";

export const GAME_STATUSES: GameStatus[] = ["draft", "published", "rejected"];
export const GAME_PROVIDERS: GameProvider[] = [
  "gamepix",
  "gamedistribution",
  "gamemonetize",
  "manual",
];

export const PROVIDER_LABEL: Record<GameProvider, string> = {
  gamepix: "GamePix",
  gamedistribution: "GameDistribution",
  gamemonetize: "GameMonetize",
  manual: "Manual",
};

export const STATUS_LABEL: Record<GameStatus, string> = {
  draft: "Draft",
  published: "Published",
  rejected: "Rejected",
};

export interface GameTaxonomyRef {
  id: string;
  slug: string;
  name: string;
}

export interface GameListItem {
  id: string;
  slug: string;
  title: string;
  status: GameStatus;
  provider: GameProvider | string;
  thumbnailUrl: string | null;
  playCount: number;
  qualityScore: number | null;
  updatedAt: string;
  createdAt: string;
  categories: GameTaxonomyRef[];
  tags: GameTaxonomyRef[];
}

export interface ListGamesResponse {
  data: GameListItem[];
  total: number;
  page: number;
  limit: number;
}

export interface ReviewerRef {
  id: string;
  email: string;
}

export interface GameDetail extends GameListItem {
  description: string | null;
  bannerUrl: string | null;
  iconUrl: string | null;
  embedType: string;
  embedUrl: string;
  width: number | null;
  height: number | null;
  orientation: string | null;
  desktopCompatible: boolean;
  mobileCompatible: boolean;
  sourceUrl: string | null;
  providerGameId: string | null;
  providerNamespace: string | null;
  providerPublishedAt: string | null;
  providerUpdatedAt: string | null;
  providerPayload: unknown;
  reviewedAt: string | null;
  reviewedBy: ReviewerRef | null;
}

export interface CreateGameInput {
  title: string;
  slug?: string;
  description?: string | null;
  thumbnailUrl?: string | null;
  bannerUrl?: string | null;
  iconUrl?: string | null;
  embedUrl: string;
  embedType?: "iframe" | "redirect";
  width?: number | null;
  height?: number | null;
  orientation?: "landscape" | "portrait" | "both" | null;
  mobileCompatible?: boolean;
  desktopCompatible?: boolean;
  categoryIds?: string[];
  tagIds?: string[];
}

export type UpdateGameInput = Partial<CreateGameInput>;

export interface ListGamesParams {
  search?: string;
  status?: GameStatus;
  provider?: GameProvider;
  categoryId?: string;
  tagId?: string;
  sort: GameSortKey;
  order: SortOrder;
  page: number;
  limit: number;
}
