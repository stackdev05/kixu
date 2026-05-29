import {
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  OnModuleInit,
} from "@nestjs/common";
import { createServiceClient, type KixuSupabaseClient } from "@kixu/db";

import type {
  GameDetail,
  GameListItem,
  GameTaxonomyRef,
  ListGamesResponse,
} from "./dto/game.response";
import type { ListGamesQueryDto } from "./dto/list-games.query";

interface GameRow {
  id: string;
  slug: string;
  title: string;
  status: string;
  provider: string;
  thumbnail_url: string | null;
  play_count: number;
  quality_score: number | null;
  updated_at: string;
  created_at: string;
}

interface GameDetailRow extends GameRow {
  description: string | null;
  banner_url: string | null;
  icon_url: string | null;
  embed_type: string;
  embed_url: string;
  width: number | null;
  height: number | null;
  orientation: string | null;
  desktop_compatible: boolean;
  mobile_compatible: boolean;
  source_url: string | null;
  provider_game_id: string | null;
  provider_namespace: string | null;
  provider_published_at: string | null;
  provider_updated_at: string | null;
  provider_payload: unknown;
  reviewed_at: string | null;
  reviewed_by: string | null;
}

const LIST_FIELDS =
  "id, slug, title, status, provider, thumbnail_url, play_count, quality_score, updated_at, created_at";

const DETAIL_FIELDS = `${LIST_FIELDS}, description, banner_url, icon_url, embed_type, embed_url, width, height, orientation, desktop_compatible, mobile_compatible, source_url, provider_game_id, provider_namespace, provider_published_at, provider_updated_at, provider_payload, reviewed_at, reviewed_by`;

@Injectable()
export class GamesService implements OnModuleInit {
  private readonly logger = new Logger(GamesService.name);
  private supabase!: KixuSupabaseClient;

  onModuleInit(): void {
    const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new InternalServerErrorException(
        "Missing Supabase env vars (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY).",
      );
    }
    this.supabase = createServiceClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  }

  async list(q: ListGamesQueryDto): Promise<ListGamesResponse> {
    const candidateIds = await this.resolveCandidateIds(q);
    if (candidateIds && candidateIds.length === 0) {
      return { data: [], total: 0, page: q.page, limit: q.limit };
    }

    const from = (q.page - 1) * q.limit;
    const to = from + q.limit - 1;

    let dataQuery = this.supabase
      .from("games")
      .select(LIST_FIELDS)
      .order(q.sort, { ascending: q.order === "asc" })
      .range(from, to);
    dataQuery = this.applyScalarFilters(dataQuery, q);
    if (candidateIds) dataQuery = dataQuery.in("id", candidateIds);

    let countQuery = this.supabase.from("games").select("id", { count: "exact", head: true });
    countQuery = this.applyScalarFilters(countQuery, q);
    if (candidateIds) countQuery = countQuery.in("id", candidateIds);

    const [{ data, error }, { count, error: countError }] = await Promise.all([
      dataQuery,
      countQuery,
    ]);

    if (error) {
      this.logger.error(`games list failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to list games");
    }
    if (countError) {
      this.logger.error(`games count failed: ${countError.message}`);
      throw new InternalServerErrorException("Failed to count games");
    }

    const rows = (data ?? []) as GameRow[];
    const taxonomy = await this.loadTaxonomy(rows.map((r) => r.id));

    const items: GameListItem[] = rows.map((row) => ({
      ...this.toListBase(row),
      categories: taxonomy.categories.get(row.id) ?? [],
      tags: taxonomy.tags.get(row.id) ?? [],
    }));

    return { data: items, total: count ?? 0, page: q.page, limit: q.limit };
  }

  async findOne(id: string): Promise<GameDetail> {
    const { data, error } = await this.supabase
      .from("games")
      .select(DETAIL_FIELDS)
      .eq("id", id)
      .maybeSingle();

    if (error) {
      this.logger.error(`game detail failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to load game");
    }
    if (!data) throw new NotFoundException("Game not found");

    const row = data as GameDetailRow;
    const taxonomy = await this.loadTaxonomy([row.id]);

    return {
      ...this.toListBase(row),
      categories: taxonomy.categories.get(row.id) ?? [],
      tags: taxonomy.tags.get(row.id) ?? [],
      description: row.description,
      bannerUrl: row.banner_url,
      iconUrl: row.icon_url,
      embedType: row.embed_type,
      embedUrl: row.embed_url,
      width: row.width,
      height: row.height,
      orientation: row.orientation,
      desktopCompatible: row.desktop_compatible,
      mobileCompatible: row.mobile_compatible,
      sourceUrl: row.source_url,
      providerGameId: row.provider_game_id,
      providerNamespace: row.provider_namespace,
      providerPublishedAt: row.provider_published_at,
      providerUpdatedAt: row.provider_updated_at,
      providerPayload: row.provider_payload,
      reviewedAt: row.reviewed_at,
      reviewedBy: row.reviewed_by,
    };
  }

  private toListBase(row: GameRow): Omit<GameListItem, "categories" | "tags"> {
    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      status: row.status,
      provider: row.provider,
      thumbnailUrl: row.thumbnail_url,
      playCount: row.play_count,
      qualityScore: row.quality_score,
      updatedAt: row.updated_at,
      createdAt: row.created_at,
    };
  }

  private applyScalarFilters<T extends { ilike: (col: string, val: string) => T; or: (filter: string) => T; eq: (col: string, val: string) => T }>(
    query: T,
    q: ListGamesQueryDto,
  ): T {
    const search = q.search?.trim();
    if (search) {
      const pattern = `%${search.replace(/[%_]/g, (m) => `\\${m}`)}%`;
      query = query.or(`title.ilike.${pattern},slug.ilike.${pattern}`);
    }
    if (q.status) query = query.eq("status", q.status);
    if (q.provider) query = query.eq("provider", q.provider);
    return query;
  }

  private async resolveCandidateIds(q: ListGamesQueryDto): Promise<string[] | null> {
    if (!q.categoryId && !q.tagId) return null;

    const sets: Set<string>[] = [];

    if (q.categoryId) {
      const { data, error } = await this.supabase
        .from("games_categories")
        .select("game_id")
        .eq("category_id", q.categoryId);
      if (error) {
        this.logger.error(`category filter failed: ${error.message}`);
        throw new InternalServerErrorException("Failed to apply category filter");
      }
      sets.push(new Set((data ?? []).map((r) => r.game_id)));
    }

    if (q.tagId) {
      const { data, error } = await this.supabase
        .from("games_tags")
        .select("game_id")
        .eq("tag_id", q.tagId);
      if (error) {
        this.logger.error(`tag filter failed: ${error.message}`);
        throw new InternalServerErrorException("Failed to apply tag filter");
      }
      sets.push(new Set((data ?? []).map((r) => r.game_id)));
    }

    return sets.reduce<string[] | null>((acc, set) => {
      if (acc === null) return [...set];
      return acc.filter((id) => set.has(id));
    }, null);
  }

  private async loadTaxonomy(gameIds: string[]): Promise<{
    categories: Map<string, GameTaxonomyRef[]>;
    tags: Map<string, GameTaxonomyRef[]>;
  }> {
    const categories = new Map<string, GameTaxonomyRef[]>();
    const tags = new Map<string, GameTaxonomyRef[]>();
    if (gameIds.length === 0) return { categories, tags };

    const [catsResult, tagsResult] = await Promise.all([
      this.supabase
        .from("games_categories")
        .select("game_id, categories(id, slug, name)")
        .in("game_id", gameIds),
      this.supabase
        .from("games_tags")
        .select("game_id, tags(id, slug, name)")
        .in("game_id", gameIds),
    ]);

    if (catsResult.error) {
      this.logger.error(`taxonomy categories load failed: ${catsResult.error.message}`);
      throw new InternalServerErrorException("Failed to load categories");
    }
    if (tagsResult.error) {
      this.logger.error(`taxonomy tags load failed: ${tagsResult.error.message}`);
      throw new InternalServerErrorException("Failed to load tags");
    }

    for (const row of (catsResult.data ?? []) as Array<{
      game_id: string;
      categories: GameTaxonomyRef | null;
    }>) {
      if (!row.categories) continue;
      const list = categories.get(row.game_id) ?? [];
      list.push(row.categories);
      categories.set(row.game_id, list);
    }

    for (const row of (tagsResult.data ?? []) as Array<{
      game_id: string;
      tags: GameTaxonomyRef | null;
    }>) {
      if (!row.tags) continue;
      const list = tags.get(row.game_id) ?? [];
      list.push(row.tags);
      tags.set(row.game_id, list);
    }

    return { categories, tags };
  }
}
