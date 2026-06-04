import {
  BadRequestException,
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
import type { BulkDeleteResponseDto, MergeResponseDto, MergeTagsDto } from "../categories/dto/bulk-category.dto";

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
    const ascending = query.order !== "desc";
    const trimmed = search?.trim() || null;

    if (query.sort === "games_count") {
      type TagsByGamesRpc = (fn: string, args: Record<string, unknown>) => Promise<{
        data: Array<{ id: string; slug: string; name: string; created_at: string; updated_at: string; games_count: number }> | null;
        error: { message: string } | null;
      }>;
      const { data: rpcData, error: rpcError } = await (this.supabase.rpc as unknown as TagsByGamesRpc)(
        'list_tags_by_games',
        { p_ascending: ascending, p_limit: limit, p_offset: offset, p_search: trimmed },
      );
      if (rpcError) { this.logger.error(`tags list failed: ${rpcError.message}`); throw new InternalServerErrorException("Failed to list tags"); }
      let countQ = this.supabase.from("tags").select("id", { count: "exact", head: true });
      if (trimmed) {
        const pattern = `%${trimmed.replace(/[%_]/g, (m) => `\\${m}`).replaceAll(',', '')}%`;
        countQ = countQ.or(`name.ilike.${pattern},slug.ilike.${pattern}`);
      }
      const { count: totalCount } = await countQ;
      const rows = (rpcData ?? []);
      const countsMap = new Map(rows.map(r => [r.id, r.games_count]));
      return {
        data: rows.map(r => this.toResponse({ id: r.id, slug: r.slug, name: r.name, created_at: r.created_at, updated_at: r.updated_at } as unknown as TagRow, countsMap.get(r.id) ?? 0)),
        total: totalCount ?? 0, page, limit,
      };
    }

    let q = this.supabase
      .from("tags")
      .select("id, slug, name, created_at, updated_at", { count: "exact" })
      .order(query.sort, { ascending })
      .order("id", { ascending: true })
      .range(offset, offset + limit - 1);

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

  async bulkDelete(ids: string[]): Promise<BulkDeleteResponseDto> {
    const deduped = [...new Set(ids)];

    const { data: existing, error: existingError } = await this.supabase
      .from("tags").select("id").in("id", deduped);
    if (existingError) throw existingError;
    const existingIds = (existing ?? []).map((r) => r.id);

    if (existingIds.length === 0) {
      return { deleted: 0, notFound: deduped.length, gamesAffected: 0 };
    }

    const { data: links, error: linksError } = await this.supabase
      .from("games_tags").select("game_id").in("tag_id", existingIds);
    if (linksError) throw linksError;
    const gamesAffected = new Set((links ?? []).map((r) => r.game_id)).size;

    const { error: unlinkError } = await this.supabase
      .from("games_tags").delete().in("tag_id", existingIds);
    if (unlinkError) throw unlinkError;

    const { error } = await this.supabase.from("tags").delete().in("id", existingIds);
    if (error) throw error;

    return { deleted: existingIds.length, notFound: deduped.length - existingIds.length, gamesAffected };
  }

  async merge(dto: MergeTagsDto): Promise<MergeResponseDto> {
    let targetId: string;

    if (dto.target.mode === "existing") {
      if (!dto.target.id) throw new BadRequestException("target.id required for mode=existing");
      const { data } = await this.supabase.from("tags").select("id").eq("id", dto.target.id).maybeSingle();
      if (!data) throw new NotFoundException("Target tag not found");
      targetId = dto.target.id;
    } else {
      if (!dto.target.name || !dto.target.slug) throw new BadRequestException("target.name and target.slug required for mode=new");
      const { data: existing } = await this.supabase.from("tags").select("id").eq("slug", dto.target.slug).maybeSingle();
      if (existing) {
        if (dto.sourceIds.includes(existing.id)) {
          targetId = existing.id;
        } else {
          throw new ConflictException({
            code: "SLUG_COLLISION",
            slug: dto.target.slug,
            message: `A tag with slug '${dto.target.slug}' already exists. Add it to your selection to merge into it, or choose a different name.`,
          });
        }
      } else {
        const { data: created, error } = await this.supabase
          .from("tags").insert({ name: dto.target.name, slug: dto.target.slug }).select("id").single();
        if (error) {
          if (error.code === "23505") throw new ConflictException({ code: "SLUG_COLLISION", slug: dto.target.slug, message: `A tag with slug '${dto.target.slug}' already exists.` });
          throw error;
        }
        targetId = created.id;
      }
    }

    type MergeRpc = (fn: string, args: Record<string, unknown>) => Promise<{ data: { gamesAffected: number; deletedIds: string[] } | null; error: { message: string } | null }>;
    const { data: result, error: mergeError } = await (this.supabase.rpc as unknown as MergeRpc)("merge_tags", { p_source_ids: dto.sourceIds, p_target_id: targetId });
    if (mergeError) throw new InternalServerErrorException(mergeError.message);

    const { data: target } = await this.supabase.from("tags").select("id, name, slug").eq("id", targetId).single();

    return {
      gamesAffected: result?.gamesAffected ?? 0,
      deletedIds: result?.deletedIds ?? [],
      target: target as { id: string; name: string; slug: string },
    };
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
