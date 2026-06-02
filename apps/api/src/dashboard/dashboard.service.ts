import {
  Injectable,
  InternalServerErrorException,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { createServiceClient, type KixuSupabaseClient } from '@kixu/db';

import { PROVIDER_NAMES, type ProviderName } from '../ingest/dto/start-run.dto';
import type { RunStatus } from '../ingest/dto/list-runs.query';
import type {
  DashboardGamesStats,
  DashboardProviderStats,
  DashboardStatsResponse,
} from './dto/dashboard-stats.response';

@Injectable()
export class DashboardService implements OnModuleInit {
  private readonly logger = new Logger(DashboardService.name);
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

  async getStats(): Promise<DashboardStatsResponse> {
    const [games, providers] = await Promise.all([
      this.gamesStats(),
      this.providerStats(),
    ]);
    return { games, providers };
  }

  private async gamesStats(): Promise<DashboardGamesStats> {
    const [total, published, drafts, rejected] = await Promise.all([
      this.countGames(),
      this.countGames('published'),
      this.countGames('draft'),
      this.countGames('rejected'),
    ]);
    return { published, drafts, rejected, total };
  }

  private async countGames(status?: string): Promise<number> {
    let query = this.supabase.from('games').select('id', { count: 'exact', head: true });
    if (status) query = query.eq('status', status);

    const { count, error } = await query;
    if (error) {
      this.logger.error(`games count failed: ${error.message}`);
      throw new InternalServerErrorException('Failed to count games');
    }
    return count ?? 0;
  }

  private async providerStats(): Promise<DashboardProviderStats[]> {
    return Promise.all(PROVIDER_NAMES.map((provider) => this.providerStat(provider)));
  }

  private async providerStat(provider: ProviderName): Promise<DashboardProviderStats> {
    const [gameCount, lastRun] = await Promise.all([
      this.countProviderGames(provider),
      this.lastRun(provider),
    ]);

    return {
      provider,
      gameCount,
      lastRunAt: lastRun?.started_at ?? null,
      lastRunStatus: (lastRun?.status as RunStatus | undefined) ?? null,
    };
  }

  private async countProviderGames(provider: ProviderName): Promise<number> {
    const { count, error } = await this.supabase
      .from('games')
      .select('id', { count: 'exact', head: true })
      .eq('provider', provider);

    if (error) {
      this.logger.error(`provider game count failed: ${error.message}`);
      throw new InternalServerErrorException('Failed to count provider games');
    }
    return count ?? 0;
  }

  private async lastRun(
    provider: ProviderName,
  ): Promise<{ started_at: string; status: string } | null> {
    const { data, error } = await this.supabase
      .from('ingest_runs')
      .select('started_at, status')
      .eq('provider', provider)
      .order('started_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      this.logger.error(`provider last-run lookup failed: ${error.message}`);
      throw new InternalServerErrorException('Failed to load provider run history');
    }
    return data ?? null;
  }
}
