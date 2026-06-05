import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  OnModuleInit,
} from "@nestjs/common";
import { createServiceClient, type KixuSupabaseClient } from "@kixu/db";

import { CreateCategoryDto, SLUG_REGEX } from "./dto/create-category.dto";
import { UpdateCategoryDto } from "./dto/update-category.dto";
import { ListCategoriesQueryDto } from "./dto/list-categories.query";
import type {
  ImportCategoriesResponseDto,
  ImportCategoryItem,
  ImportInvalidEntry,
} from "./dto/import-categories.dto";
import type { CategoryResponse, ListCategoriesResponse } from "./dto/category.response";
import type {
  BulkDeleteResponseDto,
  CategoryDeleteResponse,
} from "./dto/bulk-category.dto";

interface CategoryRow {
  id: string;
  slug: string;
  name: string;
  thumbnail_url: string | null;
  created_at: string;
  updated_at: string;
}

@Injectable()
export class CategoriesService implements OnModuleInit {
  private readonly logger = new Logger(CategoriesService.name);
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

  async list(query: ListCategoriesQueryDto): Promise<ListCategoriesResponse> {
    const { page, limit, search } = query;
    const offset = (page - 1) * limit;
    const ascending = query.order !== "desc";
    const trimmed = search?.trim() || null;

    if (query.sort === "games_count") {
      type CatsByGamesRpc = (fn: string, args: Record<string, unknown>) => Promise<{
        data: Array<{ id: string; slug: string; name: string; thumbnail_url: string | null; created_at: string; updated_at: string; games_count: number }> | null;
        error: { message: string } | null;
      }>;
      const { data: rpcData, error: rpcError } = await (this.supabase.rpc as unknown as CatsByGamesRpc)(
        'list_categories_by_games',
        { p_ascending: ascending, p_limit: limit, p_offset: offset, p_search: trimmed },
      );
      if (rpcError) { this.logger.error(`categories list failed: ${rpcError.message}`); throw new InternalServerErrorException("Failed to list categories"); }
      let countQ = this.supabase.from("categories").select("id", { count: "exact", head: true });
      if (trimmed) {
        const pattern = `%${trimmed.replace(/[%_]/g, (m) => `\\${m}`).replaceAll(',', '')}%`;
        countQ = countQ.or(`name.ilike.${pattern},slug.ilike.${pattern}`);
      }
      const { count: totalCount } = await countQ;
      const rows = (rpcData ?? []);
      return {
        data: rows.map(r => this.toResponse({ id: r.id, slug: r.slug, name: r.name, thumbnail_url: r.thumbnail_url, created_at: r.created_at, updated_at: r.updated_at } as unknown as CategoryRow, r.games_count)),
        total: totalCount ?? 0, page, limit,
      };
    }

    let dbQuery = this.supabase
      .from("categories")
      .select("id, slug, name, thumbnail_url, created_at, updated_at", { count: "exact" })
      .order(query.sort, { ascending })
      .order("id", { ascending: true })
      .range(offset, offset + limit - 1);

    if (trimmed) {
      const pattern = `%${trimmed.replace(/[%_]/g, (m) => `\\${m}`).replaceAll(',', '')}%`;
      dbQuery = dbQuery.or(`name.ilike.${pattern},slug.ilike.${pattern}`);
    }

    const { data, error, count } = await dbQuery;
    if (error) {
      this.logger.error(`categories list failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to list categories");
    }

    const rows = (data ?? []) as unknown as CategoryRow[];
    const total = count ?? 0;

    if (rows.length === 0) {
      return { data: [], total, page, limit };
    }

    const counts = await this.gamesCountByCategory(rows.map((r) => r.id));
    return {
      data: rows.map((row) => this.toResponse(row, counts.get(row.id) ?? 0)),
      total,
      page,
      limit,
    };
  }

  async create(dto: CreateCategoryDto): Promise<CategoryResponse> {
    const { data, error } = await this.supabase
      .from("categories")
      .insert({ name: dto.name, slug: dto.slug, thumbnail_url: dto.thumbnailUrl ?? null })
      .select("id, slug, name, thumbnail_url, created_at, updated_at")
      .single();

    if (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException("Slug already in use");
      }
      this.logger.error(`categories insert failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to create category");
    }

    return this.toResponse(data as unknown as CategoryRow, 0);
  }

  async importCategories(items: ImportCategoryItem[]): Promise<ImportCategoriesResponseDto> {
    const invalidEntries: ImportInvalidEntry[] = [];
    const seen = new Set<string>();
    const toCreate: Array<{ slug: string; name: string }> = [];
    let skipped = 0;

    items.forEach((item, index) => {
      const rawName = typeof item?.name === "string" ? item.name.trim() : "";
      const slug = typeof item?.slug === "string" ? item.slug.trim().toLowerCase() : "";

      if (!rawName || rawName.length > 100) {
        invalidEntries.push({ index, reason: "name must be 1–100 characters" });
        return;
      }
      if (!slug || slug.length > 60 || !SLUG_REGEX.test(slug)) {
        invalidEntries.push({ index, reason: "slug must be lowercase kebab-case (a–z, 0–9, hyphens), max 60 chars" });
        return;
      }
      if (seen.has(slug)) {
        skipped += 1; // duplicate within the file
        return;
      }
      seen.add(slug);
      toCreate.push({ slug, name: rawName });
    });

    let created = 0;
    // ON CONFLICT DO NOTHING via the slug unique index: only new rows come back,
    // existing slugs are skipped without a per-row round trip.
    for (let i = 0; i < toCreate.length; i += 500) {
      const chunk = toCreate.slice(i, i + 500).map((c) => ({ ...c, thumbnail_url: null }));
      const { data, error } = await this.supabase
        .from("categories")
        .upsert(chunk, { onConflict: "slug", ignoreDuplicates: true })
        .select("id");
      if (error) {
        this.logger.error(`categories import failed: ${error.message}`);
        throw new InternalServerErrorException("Failed to import categories");
      }
      created += data?.length ?? 0;
    }

    skipped += toCreate.length - created; // slugs that already existed

    return { created, skipped, invalid: invalidEntries.length, invalidEntries: invalidEntries.slice(0, 50) };
  }

  async update(id: string, dto: UpdateCategoryDto): Promise<CategoryResponse> {
    const patch: Partial<Pick<CategoryRow, "name" | "slug" | "thumbnail_url">> = {};
    if (dto.name !== undefined) patch.name = dto.name;
    if (dto.slug !== undefined) patch.slug = dto.slug;
    if (dto.thumbnailUrl !== undefined) patch.thumbnail_url = dto.thumbnailUrl ?? null;

    if (Object.keys(patch).length === 0) {
      const existing = await this.findById(id);
      const count = (await this.gamesCountByCategory([id])).get(id) ?? 0;
      return this.toResponse(existing, count);
    }

    const { data, error } = await this.supabase
      .from("categories")
      .update(patch)
      .eq("id", id)
      .select("id, slug, name, thumbnail_url, created_at, updated_at")
      .maybeSingle();

    if (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException("Slug already in use");
      }
      this.logger.error(`categories update failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to update category");
    }

    if (!data) throw new NotFoundException("Category not found");

    const count = (await this.gamesCountByCategory([id])).get(id) ?? 0;
    return this.toResponse(data as unknown as CategoryRow, count);
  }

  async remove(id: string): Promise<CategoryDeleteResponse> {
    await this.findById(id);
    const gamesAffected = (await this.gamesCountByCategory([id])).get(id) ?? 0;

    // games.category_id FK is ON DELETE SET NULL — DB handles the nullification automatically.
    const { error } = await this.supabase.from("categories").delete().eq("id", id);
    if (error) {
      this.logger.error(`categories delete failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to delete category");
    }
    return { gamesAffected };
  }

  async bulkDelete(ids: string[]): Promise<BulkDeleteResponseDto> {
    const deduped = [...new Set(ids)];

    const { data: existing, error: existingError } = await this.supabase
      .from("categories").select("id").in("id", deduped);
    if (existingError) throw existingError;
    const existingIds = (existing ?? []).map((r) => r.id);

    if (existingIds.length === 0) {
      return { deleted: 0, notFound: deduped.length, gamesAffected: 0 };
    }

    const { data: links, error: linksError } = await this.supabase
      .from("games").select("id").in("category_id", existingIds);
    if (linksError) throw linksError;
    const gamesAffected = (links ?? []).length;

    // games.category_id FK is ON DELETE SET NULL — DB handles nullification on delete.
    const { error } = await this.supabase.from("categories").delete().in("id", existingIds);
    if (error) throw error;

    return { deleted: existingIds.length, notFound: deduped.length - existingIds.length, gamesAffected };
  }

  private async findById(id: string): Promise<CategoryRow> {
    const { data, error } = await this.supabase
      .from("categories")
      .select("id, slug, name, thumbnail_url, created_at, updated_at")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      this.logger.error(`categories lookup failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to load category");
    }
    if (!data) throw new NotFoundException("Category not found");
    return data as unknown as CategoryRow;
  }

  private async gamesCountByCategory(ids: string[]): Promise<Map<string, number>> {
    const counts = new Map<string, number>();
    if (ids.length === 0) return counts;

    // Aggregate in SQL — a client-side row tally hits PostgREST's max_rows cap
    // and undercounts (showing 0) once a category set spans many games.
    type CountRpc = (
      fn: string,
      args: Record<string, unknown>,
    ) => Promise<{
      data: Array<{ category_id: string; game_count: number }> | null;
      error: { message: string } | null;
    }>;
    const { data, error } = await (this.supabase.rpc as unknown as CountRpc)(
      "count_games_by_category_ids",
      { p_category_ids: ids },
    );

    if (error) {
      this.logger.error(`games count by category failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to load category usage");
    }

    for (const row of data ?? []) {
      counts.set(row.category_id, Number(row.game_count));
    }
    return counts;
  }

  private toResponse(row: CategoryRow, gamesCount: number): CategoryResponse {
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      thumbnailUrl: row.thumbnail_url,
      gamesCount,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private isUniqueViolation(error: { code?: string | null }): boolean {
    return error.code === "23505";
  }
}
