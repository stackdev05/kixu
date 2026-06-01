import { Injectable, InternalServerErrorException, OnModuleInit } from '@nestjs/common';
import { createServiceClient, type KixuSupabaseClient } from '@kixu/db';
import { slugify } from '../../lib/slug';

@Injectable()
export class TaxonomyService implements OnModuleInit {
  private supabase!: KixuSupabaseClient;
  private readonly categoryCache = new Map<string, string>();
  private readonly tagCache = new Map<string, string>();

  onModuleInit(): void {
    const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new InternalServerErrorException(
        'Missing Supabase env vars (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY).',
      );
    }
    this.supabase = createServiceClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  }

  async linkGameToTaxonomy(
    gameId: string,
    categoryNames: string[],
    tagNames: string[],
  ): Promise<void> {
    const categoryIds = await Promise.all(categoryNames.map(n => this.upsertCategory(n)));
    const tagIds = await Promise.all(tagNames.map(n => this.upsertTag(n)));

    if (categoryIds.length > 0) {
      const { error } = await this.supabase
        .from('games_categories')
        .upsert(
          categoryIds.map(category_id => ({ game_id: gameId, category_id })),
          { ignoreDuplicates: true },
        );
      if (error) throw error;
    }

    if (tagIds.length > 0) {
      const { error } = await this.supabase
        .from('games_tags')
        .upsert(
          tagIds.map(tag_id => ({ game_id: gameId, tag_id })),
          { ignoreDuplicates: true },
        );
      if (error) throw error;
    }
  }

  private async upsertCategory(name: string): Promise<string> {
    const slug = slugify(name, 60);

    const cached = this.categoryCache.get(slug);
    if (cached) return cached;

    const { data: existing } = await this.supabase
      .from('categories')
      .select('id')
      .eq('slug', slug)
      .maybeSingle();

    if (existing) {
      this.categoryCache.set(slug, existing.id);
      return existing.id;
    }

    const { data, error } = await this.supabase
      .from('categories')
      .insert({ name, slug, thumbnail_url: null })
      .select('id')
      .single();

    if (error) {
      if (error.code === '23505') {
        // Concurrent insert won the race — re-fetch the winner
        const { data: race, error: refetchError } = await this.supabase
          .from('categories')
          .select('id')
          .eq('slug', slug)
          .maybeSingle();
        if (refetchError) throw refetchError;
        if (!race) throw new Error(`Category slug '${slug}' conflict but row not found on refetch`);
        this.categoryCache.set(slug, race.id);
        return race.id;
      }
      throw error;
    }

    this.categoryCache.set(slug, data.id);
    return data.id;
  }

  private async upsertTag(name: string): Promise<string> {
    const slug = slugify(name, 40);

    const cached = this.tagCache.get(slug);
    if (cached) return cached;

    const { data: existing } = await this.supabase
      .from('tags')
      .select('id')
      .eq('slug', slug)
      .maybeSingle();

    if (existing) {
      this.tagCache.set(slug, existing.id);
      return existing.id;
    }

    const { data, error } = await this.supabase
      .from('tags')
      .insert({ name, slug })
      .select('id')
      .single();

    if (error) {
      if (error.code === '23505') {
        const { data: race, error: refetchError } = await this.supabase
          .from('tags')
          .select('id')
          .eq('slug', slug)
          .maybeSingle();
        if (refetchError) throw refetchError;
        if (!race) throw new Error(`Tag slug '${slug}' conflict but row not found on refetch`);
        this.tagCache.set(slug, race.id);
        return race.id;
      }
      throw error;
    }

    this.tagCache.set(slug, data.id);
    return data.id;
  }
}
