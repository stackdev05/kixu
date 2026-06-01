import {
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  OnModuleInit,
} from "@nestjs/common";
import { createServiceClient, type KixuSupabaseClient } from "@kixu/db";

import { CreateCategoryDto } from "./dto/create-category.dto";
import { UpdateCategoryDto } from "./dto/update-category.dto";
import { ListCategoriesQueryDto } from "./dto/list-categories.query";
import type { CategoryResponse, ListCategoriesResponse } from "./dto/category.response";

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

    const validSortKeys = ["name", "created_at", "updated_at"] as const;
    const sortKey = validSortKeys.includes(query.sort as typeof validSortKeys[number]) ? query.sort : "name";
    const ascending = query.order !== "desc";

    let dbQuery = this.supabase
      .from("categories")
      .select("id, slug, name, thumbnail_url, created_at, updated_at", { count: "exact" })
      .order(sortKey, { ascending })
      .range(offset, offset + limit - 1);

    const trimmed = search?.trim();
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

  async remove(id: string): Promise<void> {
    await this.findById(id);

    const gamesCount = (await this.gamesCountByCategory([id])).get(id) ?? 0;
    if (gamesCount > 0) {
      throw new HttpException(
        {
          statusCode: HttpStatus.CONFLICT,
          code: "CATEGORY_IN_USE",
          gamesCount,
          message: "Cannot delete category in use",
        },
        HttpStatus.CONFLICT,
      );
    }

    const { error } = await this.supabase.from("categories").delete().eq("id", id);
    if (error) {
      if (error.code === "23503") {
        throw new HttpException(
          {
            statusCode: HttpStatus.CONFLICT,
            code: "CATEGORY_IN_USE",
            gamesCount: -1,
            message: "Cannot delete category in use",
          },
          HttpStatus.CONFLICT,
        );
      }
      this.logger.error(`categories delete failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to delete category");
    }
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

    type CountRpc = (fn: string, args: Record<string, unknown>) => Promise<{ data: Array<{ category_id: string; game_count: number }> | null; error: { message: string } | null }>;
    const { data, error } = await (this.supabase.rpc as unknown as CountRpc)("count_games_by_category_ids", {
      p_category_ids: ids,
    });

    if (error) {
      this.logger.error(`games_categories count failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to load category usage");
    }

    for (const row of ((data ?? []) as Array<{ category_id: string; game_count: number | string }>)) {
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
