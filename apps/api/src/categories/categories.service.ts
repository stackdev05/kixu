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
import type { CategoryResponse } from "./dto/category.response";

interface CategoryRow {
  id: string;
  slug: string;
  name: string;
  thumbnail_url: string | null;
  created_at: string;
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

  async list(search?: string): Promise<CategoryResponse[]> {
    let query = this.supabase
      .from("categories")
      .select("id, slug, name, thumbnail_url, created_at")
      .order("name", { ascending: true });

    const trimmed = search?.trim();
    if (trimmed) {
      const pattern = `%${trimmed.replace(/[%_]/g, (m) => `\\${m}`)}%`;
      query = query.or(`name.ilike.${pattern},slug.ilike.${pattern}`);
    }

    const { data, error } = await query;
    if (error) {
      this.logger.error(`categories list failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to list categories");
    }

    const rows = (data ?? []) as CategoryRow[];
    if (rows.length === 0) return [];

    const counts = await this.gamesCountByCategory(rows.map((r) => r.id));
    return rows.map((row) => this.toResponse(row, counts.get(row.id) ?? 0));
  }

  async create(dto: CreateCategoryDto): Promise<CategoryResponse> {
    const { data, error } = await this.supabase
      .from("categories")
      .insert({ name: dto.name, slug: dto.slug, thumbnail_url: dto.thumbnailUrl ?? null })
      .select("id, slug, name, thumbnail_url, created_at")
      .single();

    if (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException("Slug already in use");
      }
      this.logger.error(`categories insert failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to create category");
    }

    return this.toResponse(data as CategoryRow, 0);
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
      .select("id, slug, name, thumbnail_url, created_at")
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
    return this.toResponse(data as CategoryRow, count);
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
      this.logger.error(`categories delete failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to delete category");
    }
  }

  private async findById(id: string): Promise<CategoryRow> {
    const { data, error } = await this.supabase
      .from("categories")
      .select("id, slug, name, thumbnail_url, created_at")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      this.logger.error(`categories lookup failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to load category");
    }
    if (!data) throw new NotFoundException("Category not found");
    return data as CategoryRow;
  }

  private async gamesCountByCategory(ids: string[]): Promise<Map<string, number>> {
    const counts = new Map<string, number>();
    if (ids.length === 0) return counts;

    const { data, error } = await this.supabase
      .from("games_categories")
      .select("category_id")
      .in("category_id", ids);

    if (error) {
      this.logger.error(`games_categories count failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to load category usage");
    }

    for (const row of (data ?? []) as { category_id: string }[]) {
      counts.set(row.category_id, (counts.get(row.category_id) ?? 0) + 1);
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
    };
  }

  private isUniqueViolation(error: { code?: string | null }): boolean {
    return error.code === "23505";
  }
}
