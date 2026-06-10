import { Injectable, InternalServerErrorException, Logger } from "@nestjs/common";

import { PublicCategoriesService } from "../categories/public-categories.service";
import type { CategoryResponse } from "../categories/dto/category.response";
import type { GameSummaryResponse } from "../games/dto/game-summary.response";
import type { ListGamesQueryDto } from "../games/dto/list-games.query";
import { PublicGamesService } from "../games/public-games.service";
import { PublicSupabaseService } from "../public-supabase.service";
import type {
  CategoryLayoutItemResponse,
  GameLayoutItemResponse,
  LandingLayoutResponse,
} from "./dto/layout-response";

type FillStrategy = "popular" | "newest";
type ContentMode = "pinned" | "automatic";

const GAME_POOL_MAX = 200;

interface GameLayoutRow {
  id: string;
  position: number;
  size: "sm" | "md" | "lg";
  content_mode: ContentMode;
  fill_strategy: FillStrategy;
  game_id: string | null;
}

interface CategoryLayoutRow {
  id: string;
  position: number;
  size: "sm" | "md";
  content_mode: ContentMode;
  fill_strategy: FillStrategy;
  category_id: string | null;
}

@Injectable()
export class LayoutService {
  private readonly logger = new Logger(LayoutService.name);

  constructor(
    private readonly db: PublicSupabaseService,
    private readonly games: PublicGamesService,
    private readonly categories: PublicCategoriesService,
  ) {}

  async getLandingLayout(): Promise<LandingLayoutResponse> {
    const [games, categories] = await Promise.all([
      this.resolveGameLayout(),
      this.resolveCategoryLayout(),
    ]);
    return { games, categories };
  }

  private async resolveGameLayout(): Promise<GameLayoutItemResponse[]> {
    const { data, error } = await this.db.client
      .from("landing_game_layout_items")
      .select("id, position, size, content_mode, fill_strategy, game_id")
      .order("position", { ascending: true });
    if (error) {
      this.logger.error(`game layout load failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to load layout");
    }
    const rows = (data ?? []) as GameLayoutRow[];

    const pinnedIds = rows
      .filter((r) => r.content_mode === "pinned" && r.game_id)
      .map((r) => r.game_id as string);
    const popularNeeded = countAuto(rows, "popular");
    const newestNeeded = countAuto(rows, "newest");

    const [pinned, popular, newest] = await Promise.all([
      this.games.listByIds(pinnedIds),
      this.gamePool("popular", popularNeeded + pinnedIds.length),
      this.gamePool("newest", newestNeeded + pinnedIds.length),
    ]);

    // Seed with every pinned id so automatic fills never reuse a pinned game,
    // regardless of whether the automatic tile precedes the pinned one.
    const used = new Set<string>(pinnedIds);
    const popularCursor = { i: 0 };
    const newestCursor = { i: 0 };
    const resolved: GameLayoutItemResponse[] = [];

    for (const row of rows) {
      let game: GameSummaryResponse | null = null;
      if (row.content_mode === "pinned" && row.game_id) {
        const found = pinned.get(row.game_id);
        if (found) {
          game = found;
          used.add(found.id);
        }
      }
      if (!game) {
        game =
          row.fill_strategy === "newest"
            ? takeUnused(newest, newestCursor, used)
            : takeUnused(popular, popularCursor, used);
      }
      if (game) resolved.push({ id: row.id, position: row.position, size: row.size, game });
    }

    return resolved;
  }

  private async resolveCategoryLayout(): Promise<CategoryLayoutItemResponse[]> {
    const { data, error } = await this.db.client
      .from("landing_category_layout_items")
      .select("id, position, size, content_mode, fill_strategy, category_id")
      .order("position", { ascending: true });
    if (error) {
      this.logger.error(`category layout load failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to load layout");
    }
    const rows = (data ?? []) as CategoryLayoutRow[];

    const all = await this.categories.list();
    const byId = new Map(all.map((c) => [c.id, c]));
    const popular = [...all].sort((a, b) => b.gamesCount - a.gamesCount || a.name.localeCompare(b.name));
    const newest = countAuto(rows, "newest") > 0 ? await this.newestCategories(all) : [];

    const pinnedIds = rows
      .filter((r) => r.content_mode === "pinned" && r.category_id)
      .map((r) => r.category_id as string);

    // Seed with every pinned id so automatic fills never reuse a pinned category.
    const used = new Set<string>(pinnedIds);
    const popularCursor = { i: 0 };
    const newestCursor = { i: 0 };
    const resolved: CategoryLayoutItemResponse[] = [];

    for (const row of rows) {
      let category: CategoryResponse | null = null;
      if (row.content_mode === "pinned" && row.category_id) {
        const found = byId.get(row.category_id);
        if (found) {
          category = found;
          used.add(found.id);
        }
      }
      if (!category) {
        category =
          row.fill_strategy === "newest"
            ? takeUnused(newest, newestCursor, used)
            : takeUnused(popular, popularCursor, used);
      }
      if (category) resolved.push({ id: row.id, position: row.position, size: row.size, category });
    }

    return resolved;
  }

  private async gamePool(strategy: FillStrategy, count: number): Promise<GameSummaryResponse[]> {
    if (count <= 0) return [];
    const query = { sort: strategy, page: 1, limit: Math.min(GAME_POOL_MAX, count) } as ListGamesQueryDto;
    const result = await this.games.list(query);
    return result.data;
  }

  private async newestCategories(all: CategoryResponse[]): Promise<CategoryResponse[]> {
    const { data, error } = await this.db.client
      .from("categories")
      .select("id")
      .order("created_at", { ascending: false });
    if (error) {
      this.logger.error(`newest categories load failed: ${error.message}`);
      return all;
    }
    const byId = new Map(all.map((c) => [c.id, c]));
    return (data ?? [])
      .map((r) => byId.get(r.id))
      .filter((c): c is CategoryResponse => Boolean(c));
  }
}

function countAuto(
  rows: Array<{ content_mode: ContentMode; fill_strategy: FillStrategy }>,
  strategy: FillStrategy,
): number {
  return rows.filter((r) => r.content_mode === "automatic" && r.fill_strategy === strategy).length;
}

function takeUnused<T extends { id: string }>(
  pool: T[],
  cursor: { i: number },
  used: Set<string>,
): T | null {
  while (cursor.i < pool.length) {
    const candidate = pool[cursor.i++];
    if (candidate && !used.has(candidate.id)) {
      used.add(candidate.id);
      return candidate;
    }
  }
  return null;
}
