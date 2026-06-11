import {
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from "@nestjs/common";

import { PublicSupabaseService } from "../public-supabase.service";
import type { GameDetailResponse } from "./dto/game-detail.response";
import type { GameSummaryResponse, PaginatedGamesResponse } from "./dto/game-summary.response";
import type { ListGamesQueryDto } from "./dto/list-games.query";
import type { CategoryRefResponse } from "./dto/refs.response";
import {
  DETAIL_FIELDS,
  SUMMARY_FIELDS,
  type GameDetailRow,
  type GameSummaryRow,
  toDetail,
  toSummary,
} from "./game-mapper";

@Injectable()
export class PublicGamesService {
  private readonly logger = new Logger(PublicGamesService.name);

  constructor(private readonly db: PublicSupabaseService) {}

  async list(q: ListGamesQueryDto): Promise<PaginatedGamesResponse> {
    const empty: PaginatedGamesResponse = { data: [], total: 0, page: q.page, limit: q.limit };

    let categoryId: string | undefined;
    if (q.categorySlug) {
      categoryId = await this.resolveCategoryId(q.categorySlug);
      if (!categoryId) return empty;
    }

    let developerIds: string[] | undefined;
    if (q.developerSlug) {
      developerIds = await this.resolveDeveloperIds(q.developerSlug);
      if (developerIds.length === 0) return empty;
    }

    const from = (q.page - 1) * q.limit;
    const to = from + q.limit - 1;
    const ascending = false;
    const sortColumn = q.sort === "newest" ? "created_at" : "play_count";

    let dataQuery = this.db.client
      .from("games")
      .select(SUMMARY_FIELDS)
      .order(sortColumn, { ascending })
      .order("id", { ascending: true })
      .range(from, to);
    dataQuery = this.applyFilters(dataQuery, q.q, categoryId, developerIds);

    let countQuery = this.db.client
      .from("games")
      .select("id", { count: "exact", head: true });
    countQuery = this.applyFilters(countQuery, q.q, categoryId, developerIds);

    const [{ data, error }, { count, error: countError }] = await Promise.all([
      dataQuery,
      countQuery,
    ]);

    if (error) {
      this.logger.error(`public games list failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to list games");
    }
    if (countError) {
      this.logger.error(`public games count failed: ${countError.message}`);
      throw new InternalServerErrorException("Failed to count games");
    }

    const rows = (data ?? []) as unknown as GameSummaryRow[];
    const secondaryByGame = await this.loadSecondaryCategories(rows.map((r) => r.id));
    for (const row of rows) row.secondaryCategories = secondaryByGame.get(row.id) ?? [];

    return {
      data: rows.map(toSummary),
      total: count ?? 0,
      page: q.page,
      limit: q.limit,
    };
  }

  async findBySlug(slug: string): Promise<GameDetailResponse> {
    const { data, error } = await this.db.client
      .from("games")
      .select(DETAIL_FIELDS)
      .eq("slug", slug)
      .maybeSingle();

    if (error) {
      this.logger.error(`public game detail failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to load game");
    }
    if (!data) throw new NotFoundException("Game not found");

    const row = data as unknown as GameDetailRow;
    const secondaryByGame = await this.loadSecondaryCategories([row.id]);
    row.secondaryCategories = secondaryByGame.get(row.id) ?? [];

    return toDetail(row);
  }

  async listByIds(ids: string[]): Promise<Map<string, GameSummaryResponse>> {
    const byId = new Map<string, GameSummaryResponse>();
    if (ids.length === 0) return byId;

    const { data, error } = await this.db.client.from("games").select(SUMMARY_FIELDS).in("id", ids);
    if (error) {
      this.logger.error(`public games by ids failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to load games");
    }

    const rows = (data ?? []) as unknown as GameSummaryRow[];
    const secondaryByGame = await this.loadSecondaryCategories(rows.map((r) => r.id));
    for (const row of rows) {
      row.secondaryCategories = secondaryByGame.get(row.id) ?? [];
      byId.set(row.id, toSummary(row));
    }
    return byId;
  }

  /** Non-primary categories per game, keyed by game id, each list sorted by name. */
  private async loadSecondaryCategories(
    gameIds: string[],
  ): Promise<Map<string, CategoryRefResponse[]>> {
    const byGame = new Map<string, CategoryRefResponse[]>();
    if (gameIds.length === 0) return byGame;

    const { data, error } = await this.db.client
      .from("games_categories")
      .select("game_id, category:categories(id, slug, name, thumbnail:thumbnail_url)")
      .in("game_id", gameIds)
      .eq("is_primary", false);

    if (error) {
      this.logger.error(`secondary categories load failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to load categories");
    }

    for (const row of (data ?? []) as Array<{
      game_id: string;
      category: CategoryRefResponse | null;
    }>) {
      if (!row.category) continue;
      const list = byGame.get(row.game_id) ?? [];
      list.push(row.category);
      byGame.set(row.game_id, list);
    }

    for (const list of byGame.values()) {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }
    return byGame;
  }

  private async resolveCategoryId(slug: string): Promise<string | undefined> {
    const { data, error } = await this.db.client
      .from("categories")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();
    if (error) {
      this.logger.error(`category lookup failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to resolve category");
    }
    return data?.id;
  }

  // A developer is identified publicly by slug, which can span multiple provider
  // rows; return every matching id so a developer's games merge across providers.
  private async resolveDeveloperIds(slug: string): Promise<string[]> {
    const { data, error } = await this.db.client
      .from("developers")
      .select("id")
      .eq("slug", slug);
    if (error) {
      this.logger.error(`developer lookup failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to resolve developer");
    }
    return (data ?? []).map((row) => row.id);
  }

  private applyFilters<
    T extends {
      ilike: (col: string, val: string) => T;
      eq: (col: string, val: string) => T;
      in: (col: string, vals: string[]) => T;
    },
  >(
    query: T,
    search: string | undefined,
    categoryId: string | undefined,
    developerIds: string[] | undefined,
  ): T {
    const term = search?.trim();
    if (term) {
      const pattern = `%${term.replace(/[%_]/g, (m) => `\\${m}`)}%`;
      query = query.ilike("title", pattern);
    }
    if (categoryId) query = query.eq("category_id", categoryId);
    if (developerIds && developerIds.length > 0) query = query.in("developer_id", developerIds);
    return query;
  }
}
