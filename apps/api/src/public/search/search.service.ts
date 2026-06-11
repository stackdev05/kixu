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

    const term = q.q.trim();
    const ranked = await this.trigramSearch(term, categoryId, q.limit);
    return ranked.length > 0 ? ranked : this.ilikeSearch(term, categoryId, q.limit);
  }

  private async trigramSearch(
    term: string,
    categoryId: string | undefined,
    limit: number,
  ): Promise<GameSummaryResponse[]> {
    const { data, error } = await this.db.client.rpc("search_games_trigram", {
      p_query: term,
      p_category_id: categoryId ?? undefined,
      p_limit: limit,
    });
    if (error) {
      this.logger.error(`trigram search failed: ${error.message}`);
      throw new InternalServerErrorException("Search failed");
    }

    return this.fetchByIds((data ?? []).map((row) => row.id));
  }

  private async ilikeSearch(
    term: string,
    categoryId: string | undefined,
    limit: number,
  ): Promise<GameSummaryResponse[]> {
    const pattern = `%${term.replace(/[%_]/g, (m) => `\\${m}`)}%`;

    let query = this.db.client
      .from("games")
      .select(SUMMARY_FIELDS)
      .ilike("title", pattern)
      .order("play_count", { ascending: false })
      .order("id", { ascending: true })
      .limit(limit);
    if (categoryId) query = query.eq("category_id", categoryId);

    const { data, error } = await query;
    if (error) {
      this.logger.error(`public search failed: ${error.message}`);
      throw new InternalServerErrorException("Search failed");
    }
    return ((data ?? []) as unknown as GameSummaryRow[]).map(toSummary);
  }

  // Hydrate full summaries for the trigram-ranked ids, preserving their order.
  private async fetchByIds(ids: string[]): Promise<GameSummaryResponse[]> {
    if (ids.length === 0) return [];

    const { data, error } = await this.db.client.from("games").select(SUMMARY_FIELDS).in("id", ids);
    if (error) {
      this.logger.error(`search hydrate failed: ${error.message}`);
      throw new InternalServerErrorException("Search failed");
    }

    const byId = new Map<string, GameSummaryResponse>();
    for (const row of (data ?? []) as unknown as GameSummaryRow[]) {
      byId.set(row.id, toSummary(row));
    }
    return ids
      .map((id) => byId.get(id))
      .filter((game): game is GameSummaryResponse => Boolean(game));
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
