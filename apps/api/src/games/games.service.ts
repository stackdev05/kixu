import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  OnModuleInit,
} from "@nestjs/common";
import {
  createServiceClient,
  type Database,
  type KixuSupabaseClient,
} from "@kixu/db";

type GameInsert = Database["public"]["Tables"]["games"]["Insert"];
type GameUpdate = Database["public"]["Tables"]["games"]["Update"];
type GameCategoryInsert = Database["public"]["Tables"]["games_categories"]["Insert"];
type GameTagInsert = Database["public"]["Tables"]["games_tags"]["Insert"];

import type {
  CompanyRef,
  GameDetail,
  GameListItem,
  GameTaxonomyRef,
  ListGamesResponse,
  ReviewerRef,
} from "./dto/game.response";
import type { ListGamesQueryDto } from "./dto/list-games.query";
import type { CreateGameDto } from "./dto/create-game.dto";
import type { UpdateGameDto } from "./dto/update-game.dto";
import { GAME_STATUSES, type UpdateGameStatusDto } from "./dto/update-game-status.dto";
import type { BulkStatusResponseDto } from './dto/bulk-status.dto';
import type { BulkApplyResponseDto, BulkApplyTagsDto, BulkApplyCategoriesDto } from './dto/bulk-taxonomy.dto';

interface GameRow {
  id: string;
  slug: string;
  title: string;
  status: string;
  provider: string;
  thumbnail_url: string | null;
  play_count: number;
  provider_game_id: string | null;
  company: CompanyRef | null;
  reviewed_at: string | null;
  width: number | null;
  height: number | null;
  updated_at: string;
  created_at: string;
}

interface GameDetailRow extends GameRow {
  description: string | null;
  instructions: string | null;
  embed_url: string;
  orientation: string | null;
  desktop_compatible: boolean;
  mobile_platforms: string[];
  provider_payload: unknown;
  reviewed_by: string | null;
}

const LIST_FIELDS =
  "id, slug, title, status, provider, thumbnail_url, play_count, provider_game_id, company:companies(id, name, slug), reviewed_at, width, height, updated_at, created_at";

const DETAIL_FIELDS = `${LIST_FIELDS}, description, instructions, embed_url, orientation, desktop_compatible, mobile_platforms, provider_payload, reviewed_by`;

const FORBIDDEN_UPDATE_FIELDS = [
  "provider",
  "providerGameId",
  "providerPayload",
] as const;

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  draft: ["published", "rejected"],
  published: ["draft"],
  rejected: ["draft"],
};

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
    const from = (q.page - 1) * q.limit;
    const to = from + q.limit - 1;

    let dataQuery = this.supabase
      .from("games")
      .select(this.buildSelect(LIST_FIELDS, q))
      .order(q.sort, { ascending: q.order === "asc" })
      .order("id", { ascending: true })
      .range(from, to);
    dataQuery = this.applyScalarFilters(dataQuery, q);

    let countQuery = this.supabase
      .from("games")
      .select(this.buildSelect("id", q), { count: "exact", head: true });
    countQuery = this.applyScalarFilters(countQuery, q);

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

    const rows = (data ?? []) as unknown as GameRow[];
    const taxonomy = await this.loadTaxonomy(rows.map((r) => r.id));

    const items: GameListItem[] = rows.map((row) => ({
      ...this.toListBase(row),
      categories: taxonomy.categories.get(row.id) ?? [],
      tags: taxonomy.tags.get(row.id) ?? [],
    }));

    return { data: items, total: count ?? 0, page: q.page, limit: q.limit };
  }

  async findOne(id: string): Promise<GameDetail> {
    const row = await this.loadDetailRow(id);
    return this.toDetail(row);
  }

  async create(dto: CreateGameDto): Promise<GameDetail> {
    const baseSlug = dto.slug ?? this.slugify(dto.title);
    if (!baseSlug) {
      throw new BadRequestException("Could not derive a valid slug from title");
    }

    const insert = this.toInsertColumns(dto);
    const finalSlug = await this.insertWithUniqueSlug(insert, baseSlug, !dto.slug);

    const created = await this.findBySlug(finalSlug);
    await this.replaceTaxonomy(created.id, dto.categoryIds, dto.tagIds);
    return this.findOne(created.id);
  }

  async update(id: string, dto: UpdateGameDto, body: Record<string, unknown>): Promise<GameDetail> {
    if ("status" in body) {
      throw new HttpException(
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: "STATUS_VIA_PATCH_FORBIDDEN",
          message: "Use POST /admin/games/:id/status to change status",
        },
        HttpStatus.BAD_REQUEST,
      );
    }

    if ("developer" in body) {
      throw new HttpException(
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: "FIELD_REMOVED",
          field: "developer",
          message: 'Field "developer" has been replaced by structured company references',
        },
        HttpStatus.BAD_REQUEST,
      );
    }

    for (const field of FORBIDDEN_UPDATE_FIELDS) {
      if (field in body) {
        throw new HttpException(
          {
            statusCode: HttpStatus.BAD_REQUEST,
            code: "FIELD_NOT_EDITABLE",
            field,
            message: `Field "${field}" cannot be modified through this endpoint`,
          },
          HttpStatus.BAD_REQUEST,
        );
      }
    }

    await this.loadDetailRow(id);

    const patch = this.toUpdateColumns(dto);
    if (Object.keys(patch).length > 0) {
      const { error } = await this.supabase.from("games").update(patch).eq("id", id);
      if (error) {
        if (this.isUniqueViolation(error)) {
          throw new ConflictException("Slug already in use");
        }
        this.logger.error(`games update failed: ${error.message}`);
        throw new InternalServerErrorException("Failed to update game");
      }
    }

    if (dto.categoryIds !== undefined || dto.tagIds !== undefined) {
      await this.replaceTaxonomy(id, dto.categoryIds, dto.tagIds);
    }

    return this.findOne(id);
  }

  async updateStatus(
    id: string,
    dto: UpdateGameStatusDto,
    reviewerId: string,
  ): Promise<GameDetail> {
    const current = await this.loadDetailRow(id);

    if (current.status === dto.status) {
      throw new HttpException(
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: "NO_OP",
          message: `Game is already ${dto.status}`,
        },
        HttpStatus.BAD_REQUEST,
      );
    }

    const allowed = ALLOWED_TRANSITIONS[current.status] ?? [];
    if (!allowed.includes(dto.status)) {
      throw new HttpException(
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: "INVALID_TRANSITION",
          from: current.status,
          to: dto.status,
          message: `Cannot transition from ${current.status} to ${dto.status}`,
        },
        HttpStatus.BAD_REQUEST,
      );
    }

    const { error } = await this.supabase
      .from("games")
      .update({
        status: dto.status,
        reviewed_at: new Date().toISOString(),
        reviewed_by: reviewerId,
      })
      .eq("id", id);

    if (error) {
      this.logger.error(`games status update failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to update status");
    }

    return this.findOne(id);
  }

  private async loadDetailRow(id: string): Promise<GameDetailRow> {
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
    return data as unknown as GameDetailRow;
  }

  private async findBySlug(slug: string): Promise<GameDetailRow> {
    const { data, error } = await this.supabase
      .from("games")
      .select(DETAIL_FIELDS)
      .eq("slug", slug)
      .maybeSingle();
    if (error) {
      this.logger.error(`games find-by-slug failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to load created game");
    }
    if (!data) throw new InternalServerErrorException("Created game not found");
    return data as unknown as GameDetailRow;
  }

  private async toDetail(row: GameDetailRow): Promise<GameDetail> {
    const [taxonomy, reviewedBy] = await Promise.all([
      this.loadTaxonomy([row.id]),
      this.loadReviewer(row.reviewed_by),
    ]);

    return {
      ...this.toListBase(row),
      categories: taxonomy.categories.get(row.id) ?? [],
      tags: taxonomy.tags.get(row.id) ?? [],
      description: row.description,
      instructions: row.instructions,
      embedUrl: row.embed_url,
      orientation: row.orientation,
      desktopCompatible: row.desktop_compatible,
      mobilePlatforms: row.mobile_platforms,
      providerPayload: row.provider_payload,
      reviewedBy,
    };
  }

  private async loadReviewer(userId: string | null): Promise<ReviewerRef | null> {
    if (!userId) return null;
    const { data, error } = await this.supabase.auth.admin.getUserById(userId);
    if (error) {
      this.logger.warn(`reviewer lookup failed for ${userId}: ${error.message}`);
      return { id: userId, email: "" };
    }
    return { id: userId, email: data.user?.email ?? "" };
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
      providerGameId: row.provider_game_id,
      company: row.company,
      reviewedAt: row.reviewed_at,
      width: row.width,
      height: row.height,
      updatedAt: row.updated_at,
      createdAt: row.created_at,
    };
  }

  private toInsertColumns(dto: CreateGameDto): Omit<GameInsert, "slug"> {
    return {
      title: dto.title,
      description: dto.description ?? null,
      instructions: dto.instructions ?? null,
      thumbnail_url: dto.thumbnailUrl ?? null,
      embed_url: dto.embedUrl,
      width: dto.width ?? null,
      height: dto.height ?? null,
      orientation: dto.orientation ?? null,
      mobile_platforms: dto.mobilePlatforms ? [...new Set(dto.mobilePlatforms)] : [],
      desktop_compatible: dto.desktopCompatible ?? true,
      status: "draft",
      provider: "manual",
      provider_game_id: null,
      provider_payload: null,
    };
  }

  private toUpdateColumns(dto: UpdateGameDto): GameUpdate {
    const patch: GameUpdate = {};
    if (dto.title !== undefined) patch.title = dto.title;
    if (dto.slug !== undefined) patch.slug = dto.slug;
    if (dto.description !== undefined) patch.description = dto.description || null;
    if (dto.instructions !== undefined) patch.instructions = dto.instructions || null;
    if (dto.thumbnailUrl !== undefined) patch.thumbnail_url = dto.thumbnailUrl || null;
    if (dto.embedUrl !== undefined) patch.embed_url = dto.embedUrl;
    if (dto.width !== undefined) patch.width = dto.width ?? null;
    if (dto.height !== undefined) patch.height = dto.height ?? null;
    if (dto.orientation !== undefined) patch.orientation = dto.orientation || null;
    if (dto.mobilePlatforms !== undefined) patch.mobile_platforms = [...new Set(dto.mobilePlatforms)];
    if (dto.desktopCompatible !== undefined) patch.desktop_compatible = dto.desktopCompatible;
    return patch;
  }

  private async insertWithUniqueSlug(
    insert: Omit<GameInsert, "slug">,
    baseSlug: string,
    autoSuffixOnCollision: boolean,
  ): Promise<string> {
    const maxAttempts = 5;
    let attempt = 0;
    let slug = baseSlug;

    while (attempt < maxAttempts) {
      const { error } = await this.supabase.from("games").insert({ ...insert, slug });
      if (!error) return slug;

      if (this.isUniqueViolation(error)) {
        if (!autoSuffixOnCollision) {
          throw new ConflictException("Slug already in use");
        }
        slug = `${baseSlug}-${this.randomSuffix()}`;
        attempt += 1;
        continue;
      }

      this.logger.error(`games insert failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to create game");
    }

    throw new ConflictException("Could not generate a unique slug after retries");
  }

  private async replaceTaxonomy(
    gameId: string,
    categoryIds: string[] | undefined,
    tagIds: string[] | undefined,
  ): Promise<void> {
    if (categoryIds !== undefined) {
      await this.clearJoin("games_categories", gameId);
      if (categoryIds.length > 0) {
        const rows: GameCategoryInsert[] = categoryIds.map((id) => ({
          game_id: gameId,
          category_id: id,
        }));
        const { error } = await this.supabase.from("games_categories").insert(rows);
        if (error) {
          this.logger.error(`games_categories insert failed: ${error.message}`);
          throw new InternalServerErrorException("Failed to update categories");
        }
      }
    }
    if (tagIds !== undefined) {
      await this.clearJoin("games_tags", gameId);
      if (tagIds.length > 0) {
        const rows: GameTagInsert[] = tagIds.map((id) => ({ game_id: gameId, tag_id: id }));
        const { error } = await this.supabase.from("games_tags").insert(rows);
        if (error) {
          this.logger.error(`games_tags insert failed: ${error.message}`);
          throw new InternalServerErrorException("Failed to update tags");
        }
      }
    }
  }

  private async clearJoin(
    table: "games_categories" | "games_tags",
    gameId: string,
  ): Promise<void> {
    const { error } = await this.supabase.from(table).delete().eq("game_id", gameId);
    if (error) {
      this.logger.error(`${table} clear failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to update taxonomy");
    }
  }

  private slugify(input: string): string {
    return input
      .normalize("NFKD")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 120);
  }

  private randomSuffix(): string {
    return Math.random().toString(36).slice(2, 8);
  }

  private buildSelect(base: string, q: ListGamesQueryDto): string {
    const joins: string[] = [];
    if (q.categoryId) joins.push("games_categories!inner(category_id)");
    if (q.tagId) joins.push("games_tags!inner(tag_id)");
    return joins.length > 0 ? `${base}, ${joins.join(", ")}` : base;
  }

  private applyScalarFilters<T extends { ilike: (col: string, val: string) => T; or: (filter: string) => T; eq: (col: string, val: string) => T }>(
    query: T,
    q: ListGamesQueryDto,
  ): T {
    const search = q.search?.trim();
    if (search) {
      const pattern = `%${search.replace(/[%_]/g, (m) => `\\${m}`)}%`;
      query = query.or(`title.ilike.${pattern},slug.ilike.${pattern},provider_game_id.ilike.${pattern}`);
    }
    if (q.status) query = query.eq("status", q.status);
    if (q.provider) query = query.eq("provider", q.provider);
    if (q.categoryId) query = query.eq("games_categories.category_id", q.categoryId);
    if (q.tagId) query = query.eq("games_tags.tag_id", q.tagId);
    return query;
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

  private isUniqueViolation(error: { code?: string | null }): boolean {
    return error.code === "23505";
  }

  async bulkSetStatus(
    gameIds: string[],
    status: 'draft' | 'published' | 'rejected',
    userId: string,
  ): Promise<BulkStatusResponseDto> {
    const deduped = [...new Set(gameIds)];

    const { count: existingCount, error: countError } = await this.supabase
      .from('games')
      .select('id', { count: 'exact', head: true })
      .in('id', deduped);
    if (countError) throw countError;

    const existing = existingCount ?? 0;
    const now = new Date().toISOString();

    const { data: updatedRows, error: updateError } = await this.supabase
      .from('games')
      .update({ status, reviewed_at: now, reviewed_by: userId } as GameUpdate)
      .in('id', deduped)
      .neq('status', status)
      .select('id');
    if (updateError) throw updateError;

    const updated = updatedRows?.length ?? 0;
    return { updated, unchanged: existing - updated, notFound: deduped.length - existing };
  }

  async bulkApplyTags(dto: BulkApplyTagsDto): Promise<BulkApplyResponseDto> {
    const pairs = dto.gameIds.flatMap((gameId) =>
      dto.tagIds.map((tagId) => ({ game_id: gameId, tag_id: tagId })),
    );
    const { data, error } = await this.supabase
      .from('games_tags')
      .upsert(pairs, { ignoreDuplicates: true })
      .select('game_id');
    if (error) throw error;
    return { applied: data?.length ?? 0 };
  }

  async bulkApplyCategories(dto: BulkApplyCategoriesDto): Promise<BulkApplyResponseDto> {
    const pairs = dto.gameIds.flatMap((gameId) =>
      dto.categoryIds.map((categoryId) => ({ game_id: gameId, category_id: categoryId })),
    );
    const { data, error } = await this.supabase
      .from('games_categories')
      .upsert(pairs, { ignoreDuplicates: true })
      .select('game_id');
    if (error) throw error;
    return { applied: data?.length ?? 0 };
  }

  async deleteGame(id: string): Promise<void> {
    await this.loadDetailRow(id);
    const { error } = await this.supabase.from('games').delete().eq('id', id);
    if (error) {
      this.logger.error(`game delete failed: ${error.message}`);
      throw new InternalServerErrorException('Failed to delete game');
    }
  }

  async bulkDeleteGames(gameIds: string[]): Promise<{ deleted: number; notFound: number }> {
    const deduped = [...new Set(gameIds)];
    const { data: existing, error: existingError } = await this.supabase
      .from('games').select('id').in('id', deduped);
    if (existingError) throw existingError;
    const existingIds = (existing ?? []).map((r) => r.id);

    if (existingIds.length > 0) {
      const { error } = await this.supabase.from('games').delete().in('id', existingIds);
      if (error) throw error;
    }

    return { deleted: existingIds.length, notFound: deduped.length - existingIds.length };
  }

  static readonly STATUSES = GAME_STATUSES;
}
