import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  OnModuleInit,
} from "@nestjs/common";
import { createServiceClient, type KixuSupabaseClient } from "@kixu/db";

import type { UpdateCategoryLayoutItemDto } from "./dto/update-category-layout-item.dto";
import type { UpdateGameLayoutItemDto } from "./dto/update-game-layout-item.dto";
import type {
  CategoryLayoutItemAdminResponse,
  GameLayoutItemAdminResponse,
  LayoutCategoryRef,
  LayoutGameRef,
} from "./dto/layout-item-admin.response";

interface GameLayoutRow {
  id: string;
  position: number;
  size: "sm" | "md" | "lg";
  content_mode: "pinned" | "automatic";
  fill_strategy: "popular" | "newest";
  game_id: string | null;
}

interface CategoryLayoutRow {
  id: string;
  position: number;
  size: "sm" | "md";
  content_mode: "pinned" | "automatic";
  fill_strategy: "popular" | "newest";
  category_id: string | null;
}

@Injectable()
export class AdminLayoutService implements OnModuleInit {
  private readonly logger = new Logger(AdminLayoutService.name);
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

  async listGames(): Promise<GameLayoutItemAdminResponse[]> {
    const { data, error } = await this.supabase
      .from("landing_game_layout_items")
      .select("id, position, size, content_mode, fill_strategy, game_id")
      .order("position", { ascending: true });
    if (error) {
      this.logger.error(`game layout list failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to load game layout");
    }
    const rows = (data ?? []) as GameLayoutRow[];
    const games = await this.loadGameRefs(rows.map((r) => r.game_id));
    return rows.map((row) => this.toGameResponse(row, games));
  }

  async addGame(): Promise<GameLayoutItemAdminResponse> {
    const position = await this.nextPosition("landing_game_layout_items");
    const { data, error } = await this.supabase
      .from("landing_game_layout_items")
      .insert({ position, size: "sm", content_mode: "automatic", fill_strategy: "popular" })
      .select("id, position, size, content_mode, fill_strategy, game_id")
      .single();
    if (error || !data) {
      this.logger.error(`game tile create failed: ${error?.message}`);
      throw new InternalServerErrorException("Failed to create game tile");
    }
    return this.toGameResponse(data as GameLayoutRow, new Map());
  }

  async updateGame(id: string, dto: UpdateGameLayoutItemDto): Promise<GameLayoutItemAdminResponse> {
    const current = await this.getGameRow(id);

    const contentMode = dto.contentMode ?? current.content_mode;
    let gameId = dto.gameId !== undefined ? dto.gameId : current.game_id;
    if (contentMode === "automatic") {
      gameId = null;
    } else if (!gameId) {
      throw new BadRequestException("A pinned tile requires a game.");
    }
    if (gameId) await this.assertGameExists(gameId);

    const { data, error } = await this.supabase
      .from("landing_game_layout_items")
      .update({
        size: dto.size ?? current.size,
        content_mode: contentMode,
        fill_strategy: dto.fillStrategy ?? current.fill_strategy,
        game_id: gameId,
      })
      .eq("id", id)
      .select("id, position, size, content_mode, fill_strategy, game_id")
      .single();
    if (error || !data) {
      this.logger.error(`game tile update failed: ${error?.message}`);
      throw new InternalServerErrorException("Failed to update game tile");
    }
    const games = await this.loadGameRefs([data.game_id as string | null]);
    return this.toGameResponse(data as GameLayoutRow, games);
  }

  async deleteGame(id: string): Promise<void> {
    const { error } = await this.supabase.from("landing_game_layout_items").delete().eq("id", id);
    if (error) {
      this.logger.error(`game tile delete failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to delete game tile");
    }
  }

  async reorderGames(orderedIds: string[]): Promise<void> {
    const { error } = await this.supabase.rpc("reorder_landing_game_layout", {
      p_ordered_ids: orderedIds,
    });
    if (error) {
      this.logger.error(`game layout reorder failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to reorder game layout");
    }
  }

  async listCategories(): Promise<CategoryLayoutItemAdminResponse[]> {
    const { data, error } = await this.supabase
      .from("landing_category_layout_items")
      .select("id, position, size, content_mode, fill_strategy, category_id")
      .order("position", { ascending: true });
    if (error) {
      this.logger.error(`category layout list failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to load category layout");
    }
    const rows = (data ?? []) as CategoryLayoutRow[];
    const categories = await this.loadCategoryRefs(rows.map((r) => r.category_id));
    return rows.map((row) => this.toCategoryResponse(row, categories));
  }

  async addCategory(): Promise<CategoryLayoutItemAdminResponse> {
    const position = await this.nextPosition("landing_category_layout_items");
    const { data, error } = await this.supabase
      .from("landing_category_layout_items")
      .insert({ position, size: "sm", content_mode: "automatic", fill_strategy: "popular" })
      .select("id, position, size, content_mode, fill_strategy, category_id")
      .single();
    if (error || !data) {
      this.logger.error(`category tile create failed: ${error?.message}`);
      throw new InternalServerErrorException("Failed to create category tile");
    }
    return this.toCategoryResponse(data as CategoryLayoutRow, new Map());
  }

  async updateCategory(
    id: string,
    dto: UpdateCategoryLayoutItemDto,
  ): Promise<CategoryLayoutItemAdminResponse> {
    const current = await this.getCategoryRow(id);

    const contentMode = dto.contentMode ?? current.content_mode;
    let categoryId = dto.categoryId !== undefined ? dto.categoryId : current.category_id;
    if (contentMode === "automatic") {
      categoryId = null;
    } else if (!categoryId) {
      throw new BadRequestException("A pinned tile requires a category.");
    }
    if (categoryId) await this.assertCategoryExists(categoryId);

    const { data, error } = await this.supabase
      .from("landing_category_layout_items")
      .update({
        size: dto.size ?? current.size,
        content_mode: contentMode,
        fill_strategy: dto.fillStrategy ?? current.fill_strategy,
        category_id: categoryId,
      })
      .eq("id", id)
      .select("id, position, size, content_mode, fill_strategy, category_id")
      .single();
    if (error || !data) {
      this.logger.error(`category tile update failed: ${error?.message}`);
      throw new InternalServerErrorException("Failed to update category tile");
    }
    const categories = await this.loadCategoryRefs([data.category_id as string | null]);
    return this.toCategoryResponse(data as CategoryLayoutRow, categories);
  }

  async deleteCategory(id: string): Promise<void> {
    const { error } = await this.supabase
      .from("landing_category_layout_items")
      .delete()
      .eq("id", id);
    if (error) {
      this.logger.error(`category tile delete failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to delete category tile");
    }
  }

  async reorderCategories(orderedIds: string[]): Promise<void> {
    const { error } = await this.supabase.rpc("reorder_landing_category_layout", {
      p_ordered_ids: orderedIds,
    });
    if (error) {
      this.logger.error(`category layout reorder failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to reorder category layout");
    }
  }

  private async nextPosition(
    table: "landing_game_layout_items" | "landing_category_layout_items",
  ): Promise<number> {
    const { data, error } = await this.supabase
      .from(table)
      .select("position")
      .order("position", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) {
      this.logger.error(`next position lookup failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to create tile");
    }
    return data ? data.position + 1 : 0;
  }

  private async getGameRow(id: string): Promise<GameLayoutRow> {
    const { data, error } = await this.supabase
      .from("landing_game_layout_items")
      .select("id, position, size, content_mode, fill_strategy, game_id")
      .eq("id", id)
      .maybeSingle();
    if (error) {
      this.logger.error(`game tile lookup failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to load game tile");
    }
    if (!data) throw new NotFoundException("Game tile not found");
    return data as GameLayoutRow;
  }

  private async getCategoryRow(id: string): Promise<CategoryLayoutRow> {
    const { data, error } = await this.supabase
      .from("landing_category_layout_items")
      .select("id, position, size, content_mode, fill_strategy, category_id")
      .eq("id", id)
      .maybeSingle();
    if (error) {
      this.logger.error(`category tile lookup failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to load category tile");
    }
    if (!data) throw new NotFoundException("Category tile not found");
    return data as CategoryLayoutRow;
  }

  private async assertGameExists(gameId: string): Promise<void> {
    const { data, error } = await this.supabase
      .from("games")
      .select("id")
      .eq("id", gameId)
      .maybeSingle();
    if (error) {
      this.logger.error(`game existence check failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to validate game");
    }
    if (!data) throw new BadRequestException("Pinned game does not exist.");
  }

  private async assertCategoryExists(categoryId: string): Promise<void> {
    const { data, error } = await this.supabase
      .from("categories")
      .select("id")
      .eq("id", categoryId)
      .maybeSingle();
    if (error) {
      this.logger.error(`category existence check failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to validate category");
    }
    if (!data) throw new BadRequestException("Pinned category does not exist.");
  }

  private async loadGameRefs(ids: Array<string | null>): Promise<Map<string, LayoutGameRef>> {
    const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
    if (unique.length === 0) return new Map();
    const { data, error } = await this.supabase
      .from("games")
      .select("id, slug, title, thumbnail_url, status")
      .in("id", unique);
    if (error) {
      this.logger.error(`game refs load failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to load games");
    }
    return new Map(
      (data ?? []).map((g) => [
        g.id,
        { id: g.id, slug: g.slug, title: g.title, thumbnailUrl: g.thumbnail_url, status: g.status },
      ]),
    );
  }

  private async loadCategoryRefs(
    ids: Array<string | null>,
  ): Promise<Map<string, LayoutCategoryRef>> {
    const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
    if (unique.length === 0) return new Map();
    const { data, error } = await this.supabase
      .from("categories")
      .select("id, slug, name, thumbnail_url")
      .in("id", unique);
    if (error) {
      this.logger.error(`category refs load failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to load categories");
    }
    return new Map(
      (data ?? []).map((c) => [
        c.id,
        { id: c.id, slug: c.slug, name: c.name, thumbnailUrl: c.thumbnail_url },
      ]),
    );
  }

  private toGameResponse(
    row: GameLayoutRow,
    games: Map<string, LayoutGameRef>,
  ): GameLayoutItemAdminResponse {
    return {
      id: row.id,
      position: row.position,
      size: row.size,
      contentMode: row.content_mode,
      fillStrategy: row.fill_strategy,
      game: row.game_id ? (games.get(row.game_id) ?? null) : null,
    };
  }

  private toCategoryResponse(
    row: CategoryLayoutRow,
    categories: Map<string, LayoutCategoryRef>,
  ): CategoryLayoutItemAdminResponse {
    return {
      id: row.id,
      position: row.position,
      size: row.size,
      contentMode: row.content_mode,
      fillStrategy: row.fill_strategy,
      category: row.category_id ? (categories.get(row.category_id) ?? null) : null,
    };
  }
}
