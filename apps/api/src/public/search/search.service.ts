import { Injectable, InternalServerErrorException, Logger } from "@nestjs/common";

import { PublicSupabaseService } from "../public-supabase.service";
import type { GameSummaryResponse } from "../games/dto/game-summary.response";
import { SUMMARY_FIELDS, type GameSummaryRow, toSummary } from "../games/game-mapper";
import type { SearchQueryDto } from "./dto/search.query";

@Injectable()
export class SearchService {
  private readonly logger = new Logger(SearchService.name);

  constructor(private readonly db: PublicSupabaseService) {}

  async search(q: SearchQueryDto): Promise<GameSummaryResponse[]> {
    let categoryId: string | undefined;
    if (q.categorySlug) {
      categoryId = await this.resolveCategoryId(q.categorySlug);
      if (!categoryId) return [];
    }

    const pattern = `%${q.q.trim().replace(/[%_]/g, (m) => `\\${m}`)}%`;

    let query = this.db.client
      .from("games")
      .select(SUMMARY_FIELDS)
      .ilike("title", pattern)
      .order("play_count", { ascending: false })
      .order("id", { ascending: true })
      .limit(q.limit);
    if (categoryId) query = query.eq("category_id", categoryId);

    const { data, error } = await query;
    if (error) {
      this.logger.error(`public search failed: ${error.message}`);
      throw new InternalServerErrorException("Search failed");
    }

    const rows = (data ?? []) as unknown as GameSummaryRow[];
    return rows.map(toSummary);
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
}
