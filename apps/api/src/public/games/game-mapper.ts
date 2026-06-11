import type { GameDetailResponse } from "./dto/game-detail.response";
import type { GameSummaryResponse } from "./dto/game-summary.response";
import type { CategoryRefResponse, DeveloperRefResponse } from "./dto/refs.response";

export const SUMMARY_FIELDS =
  "id, slug, title, description, thumbnail_url, play_count, mobile_platforms, desktop_compatible, orientation, created_at, primaryCategory:categories!games_category_id_fkey(id, slug, name, thumbnail:thumbnail_url), developer:developers(id, slug, name)";

export const DETAIL_FIELDS = `${SUMMARY_FIELDS}, instructions, embed_url, width, height, provider`;

export interface GameSummaryRow {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  play_count: number;
  mobile_platforms: string[];
  desktop_compatible: boolean;
  orientation: string | null;
  created_at: string;
  primaryCategory: CategoryRefResponse | null;
  secondaryCategories: CategoryRefResponse[];
  developer: DeveloperRefResponse | null;
}

export interface GameDetailRow extends GameSummaryRow {
  instructions: string | null;
  embed_url: string;
  width: number | null;
  height: number | null;
  provider: string;
}

export function toSummary(row: GameSummaryRow): GameSummaryResponse {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    thumbnailUrl: row.thumbnail_url,
    playCount: row.play_count,
    mobilePlatforms: row.mobile_platforms ?? [],
    desktopCompatible: row.desktop_compatible,
    orientation: row.orientation,
    primaryCategory: row.primaryCategory ?? null,
    secondaryCategories: row.secondaryCategories ?? [],
    developer: row.developer ?? null,
    createdAt: row.created_at,
  };
}

export function toDetail(row: GameDetailRow): GameDetailResponse {
  return {
    ...toSummary(row),
    instructions: row.instructions,
    embedUrl: row.embed_url,
    width: row.width,
    height: row.height,
    provider: row.provider,
  };
}
