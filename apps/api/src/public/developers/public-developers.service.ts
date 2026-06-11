import { Injectable, InternalServerErrorException, Logger, NotFoundException } from "@nestjs/common";

import { PublicSupabaseService } from "../public-supabase.service";
import type { DeveloperResponse } from "./dto/developer.response";

interface DeveloperCountRow {
  id: string;
  slug: string;
  name: string;
  games_count: number;
}

@Injectable()
export class PublicDevelopersService {
  private readonly logger = new Logger(PublicDevelopersService.name);

  constructor(private readonly db: PublicSupabaseService) {}

  async list(): Promise<DeveloperResponse[]> {
    const { data, error } = await this.db.client.rpc("list_developers_with_counts");
    if (error) {
      this.logger.error(`public developers list failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to list developers");
    }
    return (data ?? []).map((row: DeveloperCountRow) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      gamesCount: Number(row.games_count),
    }));
  }

  async findBySlug(slug: string): Promise<DeveloperResponse> {
    const { data, error } = await this.db.client
      .from("developers")
      .select("id, slug, name")
      .eq("slug", slug);
    if (error) {
      this.logger.error(`public developer detail failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to load developer");
    }
    const rows = data ?? [];
    if (rows.length === 0) throw new NotFoundException("Developer not found");

    // The same slug can span multiple providers; surface them as one developer
    // and total their published games.
    const ids = rows.map((row) => row.id);
    const rep = rows.reduce((a, b) => (a.name.localeCompare(b.name) <= 0 ? a : b));
    const gamesCount = await this.countPublishedGames(ids);
    return { id: rep.id, slug: rep.slug, name: rep.name, gamesCount };
  }

  private async countPublishedGames(developerIds: string[]): Promise<number> {
    const { count, error } = await this.db.client
      .from("games")
      .select("id", { count: "exact", head: true })
      .in("developer_id", developerIds)
      .eq("status", "published");
    if (error) {
      this.logger.error(`developer game count failed: ${error.message}`);
      return 0;
    }
    return count ?? 0;
  }
}
