export type GameStatus = "draft" | "published" | "rejected";
export type GameProvider =
  | "gamepix"
  | "gamedistribution"
  | "gamemonetize"
  | "manual";
export type GameSortKey =
  | "created_at"
  | "updated_at"
  | "play_count";
export type SortOrder = "asc" | "desc";

export const GAME_STATUSES: GameStatus[] = ["draft", "published", "rejected"];
export const GAME_PROVIDERS: GameProvider[] = [
  "gamepix",
  "gamemonetize",
  "gamedistribution",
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

export interface DeveloperRef {
  id: string;
  name: string;
  slug: string;
}

export interface GameListItem {
  id: string;
  slug: string;
  title: string;
  status: GameStatus;
  provider: GameProvider | string;
  thumbnailUrl: string | null;
  playCount: number;
  providerGameId: string | null;
  developer: DeveloperRef | null;
  reviewedAt: string | null;
  width: number | null;
  height: number | null;
  updatedAt: string;
  createdAt: string;
  category: GameTaxonomyRef | null;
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
  instructions: string | null;
  embedUrl: string;
  orientation: string | null;
  desktopCompatible: boolean;
  mobilePlatforms: string[];
  providerPayload: unknown;
  reviewedBy: ReviewerRef | null;
}

export interface CreateGameInput {
  title: string;
  slug?: string;
  description?: string | null;
  instructions?: string | null;
  thumbnailUrl?: string | null;
  embedUrl: string;
  width?: number | null;
  height?: number | null;
  orientation?: "landscape" | "portrait" | "both" | null;
  desktopCompatible?: boolean;
  mobilePlatforms?: string[];
  categoryId?: string;
  tagIds?: string[];
}

export type UpdateGameInput = Partial<CreateGameInput>;

export interface BulkStatusResult {
  updated: number;
  unchanged: number;
  notFound: number;
}

export interface ListGamesParams {
  search?: string;
  status?: GameStatus;
  provider?: GameProvider;
  categoryId?: string;
  tagId?: string;
  developerId?: string;
  sort: GameSortKey;
  order: SortOrder;
  page: number;
  limit: number;
}

export interface BulkApplyResult {
  applied: number;
}

export interface BulkDeleteGamesResult {
  deleted: number;
  notFound: number;
}
