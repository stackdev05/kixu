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
import type { TagDeleteResponse, TagResponse } from "./dto/tag.response";

interface TagRow {
  id: string;
  slug: string;
  name: string;
  created_at: string;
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

  async list(search?: string): Promise<TagResponse[]> {
    let query = this.supabase
      .from("tags")
      .select("id, slug, name, created_at")
      .order("name", { ascending: true });

    const trimmed = search?.trim();
    if (trimmed) {
      const pattern = `%${trimmed.replace(/[%_]/g, (m) => `\\${m}`)}%`;
      query = query.or(`name.ilike.${pattern},slug.ilike.${pattern}`);
    }

    const { data, error } = await query;
    if (error) {
      this.logger.error(`tags list failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to list tags");
    }

    const rows = (data ?? []) as TagRow[];
    if (rows.length === 0) return [];

    const counts = await this.gamesCountByTag(rows.map((r) => r.id));
    return rows.map((row) => this.toResponse(row, counts.get(row.id) ?? 0));
  }

  async create(dto: CreateTagDto): Promise<TagResponse> {
    const { data, error } = await this.supabase
      .from("tags")
      .insert({ name: dto.name, slug: dto.slug })
      .select("id, slug, name, created_at")
      .single();

    if (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException("Slug already in use");
      }
      this.logger.error(`tags insert failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to create tag");
    }

    return this.toResponse(data as TagRow, 0);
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
      .select("id, slug, name, created_at")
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
    return this.toResponse(data as TagRow, count);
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
      .select("id, slug, name, created_at")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      this.logger.error(`tags lookup failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to load tag");
    }
    if (!data) throw new NotFoundException("Tag not found");
    return data as TagRow;
  }

  private async gamesCountByTag(ids: string[]): Promise<Map<string, number>> {
    const counts = new Map<string, number>();
    if (ids.length === 0) return counts;

    const { data, error } = await this.supabase
      .from("games_tags")
      .select("tag_id")
      .in("tag_id", ids);

    if (error) {
      this.logger.error(`games_tags count failed: ${error.message}`);
      throw new InternalServerErrorException("Failed to load tag usage");
    }

    for (const row of (data ?? []) as { tag_id: string }[]) {
      counts.set(row.tag_id, (counts.get(row.tag_id) ?? 0) + 1);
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
    };
  }

  private isUniqueViolation(error: { code?: string | null }): boolean {
    return error.code === "23505";
  }
}
