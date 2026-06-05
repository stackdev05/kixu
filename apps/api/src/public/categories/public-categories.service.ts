import {
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from "@nestjs/common";

import { PublicSupabaseService } from "../public-supabase.service";
import type { CategoryResponse } from "./dto/category.response";

interface CategoryRow {
  id: string;
  slug: string;
  name: string;
  thumbnail_url: string | null;
}

@Injectable()
export class PublicCategoriesService {
  private readonly logger = new Logger(PublicCategoriesService.name);

  constructor(private readonly db: PublicSupabaseService) {}

  async list(): Promise<CategoryResponse[]> {
    const { data, error } = await this.db.client
      .from("categories")
      .select("id, slug, name, thumbnail_url")
      .order("name", { ascending: true });

    if (error) {
      this.logger.error(`public categories list failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to list categories");
    }

    const rows = (data ?? []) as CategoryRow[];
    const counts = await Promise.all(rows.map((row) => this.countGames(row.id)));
    return rows.map((row, i) => this.toResponse(row, counts[i] ?? 0));
  }

  async findBySlug(slug: string): Promise<CategoryResponse> {
    const { data, error } = await this.db.client
      .from("categories")
      .select("id, slug, name, thumbnail_url")
      .eq("slug", slug)
      .maybeSingle();

    if (error) {
      this.logger.error(`public category detail failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to load category");
    }
    if (!data) throw new NotFoundException("Category not found");

    const row = data as CategoryRow;
    return this.toResponse(row, await this.countGames(row.id));
  }

  /** Published games whose primary category (games.category_id) is this one. */
  private async countGames(categoryId: string): Promise<number> {
    const { count, error } = await this.db.client
      .from("games")
      .select("id", { count: "exact", head: true })
      .eq("category_id", categoryId);
    if (error) {
      this.logger.error(`category games count failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to count category games");
    }
    return count ?? 0;
  }

  private toResponse(row: CategoryRow, gamesCount: number): CategoryResponse {
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      thumbnail: row.thumbnail_url,
      gamesCount,
    };
  }
}
