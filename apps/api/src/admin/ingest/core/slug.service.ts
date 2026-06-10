import { Injectable, InternalServerErrorException, OnModuleInit } from '@nestjs/common';
import { createServiceClient, type KixuSupabaseClient } from '@kixu/db';
import { slugify } from '../../../lib/slug';
import type { GameProvider } from '../../games/dto/list-games.query';

const PROVIDER_SUFFIX: Record<GameProvider, string> = {
  gamepix: 'gp',
  gamedistribution: 'gd',
  gamemonetize: 'gm',
  manual: 'mn',
};

@Injectable()
export class SlugService implements OnModuleInit {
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

  async generate(seed: string, provider: GameProvider): Promise<string> {
    const base = slugify(seed, 120);
    const suffix = PROVIDER_SUFFIX[provider];

    if (!(await this.slugExists(base))) {
      return base;
    }

    for (let i = 1; i <= 10; i++) {
      const candidate = `${base}-${suffix}-${i}`;
      if (!(await this.slugExists(candidate))) {
        return candidate;
      }
    }

    // Fallback with random suffix after exhausting numbered attempts
    return `${base}-${suffix}-${Math.random().toString(36).slice(2, 8)}`;
  }

  private async slugExists(slug: string): Promise<boolean> {
    const { data } = await this.supabase
      .from('games')
      .select('id')
      .eq('slug', slug)
      .maybeSingle();
    return data !== null;
  }
}
