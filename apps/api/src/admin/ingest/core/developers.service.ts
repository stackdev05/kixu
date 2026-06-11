import { Injectable, InternalServerErrorException, OnModuleInit } from '@nestjs/common';
import { createServiceClient, type KixuSupabaseClient } from '@kixu/db';

import type { ProviderName } from '../dto/start-run.dto';

@Injectable()
export class DevelopersService implements OnModuleInit {
  private supabase!: KixuSupabaseClient;

  onModuleInit(): void {
    const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new InternalServerErrorException(
        'Missing Supabase env vars (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY).',
      );
    }
    this.supabase = createServiceClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  }

  createRunCache(): Map<string, string> {
    return new Map<string, string>();
  }

  async upsertAndGetId(
    cache: Map<string, string>,
    provider: ProviderName,
    slug: string,
    name: string,
  ): Promise<string> {
    const cacheKey = `${provider}:${slug}`;
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    // Insert if new; never overwrite an existing name (DO NOTHING), then read the id back.
    const { data, error } = await this.supabase
      .from('developers')
      .upsert({ provider, slug, name }, { onConflict: 'provider,slug' })
      .select('id')
      .single();
    if (error) throw error;

    cache.set(cacheKey, data.id);
    return data.id;
  }
}
