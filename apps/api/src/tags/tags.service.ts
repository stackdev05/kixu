import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  OnModuleInit,
} from "@nestjs/common";
import { createServiceClient, type KixuSupabaseClient } from "@kixu/db";

import { CreateTagDto } from "./dto/create-tag.dto";
import { UpdateTagDto } from "./dto/update-tag.dto";
import type { ListTagsResponse, TagDeleteResponse, TagResponse } from "./dto/tag.response";
import type { ListTagsQueryDto } from "./dto/list-tags.query";

interface TagRow {
  id: string;
  slug: string;
  name: string;
  created_at: string;
  updated_at: string;
}

@Injectable()
export class TagsService implements OnModuleInit {
  private readonly logger = new Logger(TagsService.name);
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

  async list(query: ListTagsQueryDto): Promise<ListTagsResponse> {
    const { page, limit, search } = query;
    const offset = (page - 1) * limit;

    const validSortKeys = ["name", "created_at", "updated_at"] as const;
    const sortKey = validSortKeys.includes(query.sort as typeof validSortKeys[number]) ? query.sort : "name";
    const ascending = query.order !== "desc";

    let q = this.supabase
      .from("tags")
      .select("id, slug, name, created_at, updated_at", { count: "exact" })
      .order(sortKey, { ascending })
      .range(offset, offset + limit - 1);

    const trimmed = search?.trim();
    if (trimmed) {
      const pattern = `%${trimmed.replace(/[%_]/g, (m) => `\\${m}`).replaceAll(',', '')}%`;
      q = q.or(`name.ilike.${pattern},slug.ilike.${pattern}`);
    }

    const { data, count, error } = await q;
    if (error) {
      this.logger.error(`tags list failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to list tags");
    }

    const rows = (data ?? []) as unknown as TagRow[];
    const counts = rows.length > 0 ? await this.gamesCountByTag(rows.map((r) => r.id)) : new Map<string, number>();

    return {
      data: rows.map((row) => this.toResponse(row, counts.get(row.id) ?? 0)),
      total: count ?? 0,
      page,
      limit,
    };
  }

  async create(dto: CreateTagDto): Promise<TagResponse> {
    const { data, error } = await this.supabase
      .from("tags")
      .insert({ name: dto.name, slug: dto.slug })
      .select("id, slug, name, created_at, updated_at")
      .single();

    if (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException("Slug already in use");
      }
      this.logger.error(`tags insert failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to create tag");
    }

    return this.toResponse(data as unknown as TagRow, 0);
  }

  async update(id: string, dto: UpdateTagDto): Promise<TagResponse> {
    const patch: Partial<Pick<TagRow, "name" | "slug">> = {};
    if (dto.name !== undefined) patch.name = dto.name;
    if (dto.slug !== undefined) patch.slug = dto.slug;

    if (Object.keys(patch).length === 0) {
      const existing = await this.findById(id);
      const count = (await this.gamesCountByTag([id])).get(id) ?? 0;
      return this.toResponse(existing, count);
    }

    const { data, error } = await this.supabase
      .from("tags")
      .update(patch)
      .eq("id", id)
      .select("id, slug, name, created_at, updated_at")
      .maybeSingle();

    if (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException("Slug already in use");
      }
      this.logger.error(`tags update failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to update tag");
    }

    if (!data) throw new NotFoundException("Tag not found");

    const count = (await this.gamesCountByTag([id])).get(id) ?? 0;
    return this.toResponse(data as unknown as TagRow, count);
  }

  async remove(id: string): Promise<TagDeleteResponse> {
    await this.findById(id);

    const gamesAffected = (await this.gamesCountByTag([id])).get(id) ?? 0;

    const { error } = await this.supabase.from("tags").delete().eq("id", id);
    if (error) {
      this.logger.error(`tags delete failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to delete tag");
    }

    return { gamesAffected };
  }

  private async findById(id: string): Promise<TagRow> {
    const { data, error } = await this.supabase
      .from("tags")
      .select("id, slug, name, created_at, updated_at")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      this.logger.error(`tags lookup failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to load tag");
    }
    if (!data) throw new NotFoundException("Tag not found");
    return data as unknown as TagRow;
  }

  private async gamesCountByTag(ids: string[]): Promise<Map<string, number>> {
    const counts = new Map<string, number>();
    if (ids.length === 0) return counts;

    type CountRpc = (fn: string, args: Record<string, unknown>) => Promise<{ data: Array<{ tag_id: string; game_count: number }> | null; error: { message: string } | null }>;
    const { data, error } = await (this.supabase.rpc as unknown as CountRpc)("count_games_by_tag_ids", {
      p_tag_ids: ids,
    });

    if (error) {
      this.logger.error(`games_tags count failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to load tag usage");
    }

    for (const row of ((data ?? []) as Array<{ tag_id: string; game_count: number | string }>)) {
      counts.set(row.tag_id, Number(row.game_count));
    }
    return counts;
  }

  private toResponse(row: TagRow, gamesCount: number): TagResponse {
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      gamesCount,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private isUniqueViolation(error: { code?: string | null }): boolean {
    return error.code === "23505";
  }
}
