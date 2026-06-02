import { Injectable, InternalServerErrorException, OnModuleInit } from '@nestjs/common';
import { createServiceClient, type Json, type KixuSupabaseClient } from '@kixu/db';
import type { NormalizedGame, UpsertResult } from '../types/normalized-game';
import { SlugService } from './slug.service';
import { TaxonomyService } from './taxonomy.service';

@Injectable()
export class UpsertService implements OnModuleInit {
  private supabase!: KixuSupabaseClient;

  constructor(
    private readonly slug: SlugService,
    private readonly taxonomy: TaxonomyService,
  ) {}

  onModuleInit(): void {
    const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new InternalServerErrorException(
        'Missing Supabase env vars (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY).',
      );
    }
    this.supabase = createServiceClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  }

  async upsert(normalized: NormalizedGame): Promise<UpsertResult> {
    const { data: existing, error: lookupError } = await this.supabase
      .from('games')
      .select('id')
      .eq('provider', normalized.provider)
      .eq('provider_game_id', normalized.providerGameId)
      .maybeSingle();

    if (lookupError) throw lookupError;

    if (!existing) {
      return this.insert(normalized);
    }
    return this.update(existing.id, normalized);
  }

  private async insert(normalized: NormalizedGame): Promise<UpsertResult> {
    const gameSlug = await this.slug.generate(normalized.title, normalized.provider);

    const { data, error } = await this.supabase
      .from('games')
      .insert({
        provider: normalized.provider,
        provider_game_id: normalized.providerGameId,
        title: normalized.title,
        description: normalized.description,
        instructions: normalized.instructions,
        company_id: normalized.companyId,
        thumbnail_url: normalized.thumbnailUrl,
        embed_url: normalized.embedUrl,
        width: normalized.width,
        height: normalized.height,
        orientation: normalized.orientation,
        mobile_platforms: normalized.mobilePlatforms,
        desktop_compatible: normalized.desktopCompatible,
        provider_payload: normalized.providerPayload as unknown as Json,
        slug: gameSlug,
        // status defaults to 'draft' via DB default
      })
      .select('id')
      .single();

    if (error) throw error;

    await this.taxonomy.linkGameToTaxonomy(
      data.id,
      normalized.categoryNames,
      normalized.tagNames,
    );

    return { action: 'inserted', gameId: data.id };
  }

  private async update(gameId: string, normalized: NormalizedGame): Promise<UpsertResult> {
    const { error } = await this.supabase
      .from('games')
      .update({
        title: normalized.title,
        description: normalized.description,
        instructions: normalized.instructions,
        thumbnail_url: normalized.thumbnailUrl,
        embed_url: normalized.embedUrl,
        width: normalized.width,
        height: normalized.height,
        orientation: normalized.orientation,
        mobile_platforms: normalized.mobilePlatforms,
        desktop_compatible: normalized.desktopCompatible,
        provider_payload: normalized.providerPayload as unknown as Json,
        updated_at: new Date().toISOString(),
        // Intentionally not touched: company_id, status, reviewed_at, reviewed_by, slug, play_count, created_at
      })
      .eq('id', gameId);

    if (error) throw error;

    await this.taxonomy.linkGameToTaxonomy(gameId, normalized.categoryNames, normalized.tagNames);

    return { action: 'updated', gameId };
  }
}
