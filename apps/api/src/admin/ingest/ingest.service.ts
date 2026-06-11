import {
  ConflictException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
  OnModuleInit,
} from '@nestjs/common';
import { createServiceClient, type KixuSupabaseClient } from '@kixu/db';
import {
  GAMEDISTRIBUTION_PROVIDER,
  GAMEMONETIZE_PROVIDER,
  GAMEPIX_PROVIDER,
  type IngestProvider,
} from './providers/provider.token';
import { RunRecorderService } from './core/run-recorder.service';
import type { ProviderName } from './dto/start-run.dto';
import type { ListRunsQueryDto } from './dto/list-runs.query';
import { type IngestRunResponse, type ListRunsResponse } from './dto/ingest-run.response';

@Injectable()
export class IngestService implements OnModuleInit, OnApplicationBootstrap {
  private readonly logger = new Logger(IngestService.name);
  private supabase!: KixuSupabaseClient;

  constructor(
    private readonly runRecorder: RunRecorderService,
    @Inject(GAMEPIX_PROVIDER) private readonly gamepix: IngestProvider,
    @Inject(GAMEDISTRIBUTION_PROVIDER) private readonly gd: IngestProvider,
    @Inject(GAMEMONETIZE_PROVIDER) private readonly gm: IngestProvider,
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

  // Runs after all onModuleInit hooks complete — RunRecorderService is ready by this point.
  async onApplicationBootstrap(): Promise<void> {
    await this.cleanupOrphans();
  }

  async startRun(provider: ProviderName, userId: string, input?: unknown): Promise<string> {
    const { data: existing, error: checkError } = await this.supabase
      .from('ingest_runs')
      .select('id')
      .eq('provider', provider)
      .eq('status', 'running')
      .maybeSingle();

    if (checkError) throw checkError;

    if (existing) {
      throw new ConflictException({
        code: 'RUN_IN_PROGRESS',
        existingRunId: existing.id,
      });
    }

    const runId = await this.runRecorder.createRun(provider, userId);
    const providerInstance = this.resolveProvider(provider);

    Promise.resolve()
      .then(() => providerInstance.run(runId, input))
      .catch((err: unknown) =>
        this.runRecorder.finishFailed(
          runId,
          err instanceof Error ? err.message : String(err),
        ),
      );

    return runId;
  }

  async listRuns(query: ListRunsQueryDto): Promise<ListRunsResponse> {
    const { page, limit } = query;
    const offset = (page - 1) * limit;

    let q = this.supabase
      .from('ingest_runs')
      .select('*', { count: 'exact' })
      .order('started_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (query.provider) q = q.eq('provider', query.provider);
    if (query.status) q = q.eq('status', query.status);

    const { data, count, error } = await q;
    if (error) throw error;

    const rows = data ?? [];
    const names = await this.fetchDisplayNames(rows.map(r => r.triggered_by).filter((id): id is string => id !== null));

    return {
      data: rows.map(row => this.toResponse(row, names)),
      total: count ?? 0,
      page,
      limit,
    };
  }

  async getRun(runId: string): Promise<IngestRunResponse> {
    const { data, error } = await this.supabase
      .from('ingest_runs')
      .select('*')
      .eq('id', runId)
      .maybeSingle();

    if (error) throw error;
    if (!data) throw new NotFoundException(`Ingest run ${runId} not found`);

    const names = data.triggered_by
      ? await this.fetchDisplayNames([data.triggered_by])
      : new Map<string, string>();

    return this.toResponse(data, names);
  }

  private async fetchDisplayNames(userIds: string[]): Promise<Map<string, string>> {
    if (userIds.length === 0) return new Map();
    const { data } = await this.supabase
      .from('profiles')
      .select('id, display_name')
      .in('id', userIds);
    return new Map((data ?? []).map(p => [p.id, p.display_name]));
  }

  async cleanupOrphans(): Promise<void> {
    await this.runRecorder.markOrphanedAsFailed();
  }

  private resolveProvider(provider: ProviderName): IngestProvider {
    switch (provider) {
      case 'gamepix':
        return this.gamepix;
      case 'gamedistribution':
        return this.gd;
      case 'gamemonetize':
        return this.gm;
    }
  }

  private toResponse(row: {
    id: string;
    provider: string;
    status: string;
    triggered_by: string | null;
    started_at: string;
    finished_at: string | null;
    games_inserted: number;
    games_updated: number;
    games_skipped: number;
    error_message: string | null;
    progress: number;
  }, displayNames: Map<string, string> = new Map()): IngestRunResponse {
    const startedAt = new Date(row.started_at).getTime();
    const finishedAt = row.finished_at ? new Date(row.finished_at).getTime() : Date.now();
    const durationMs = finishedAt - startedAt;

    return {
      id: row.id,
      provider: row.provider as ProviderName,
      status: row.status as IngestRunResponse['status'],
      triggeredBy: row.triggered_by ? (displayNames.get(row.triggered_by) ?? row.triggered_by) : null,
      startedAt: row.started_at,
      finishedAt: row.finished_at,
      gamesInserted: row.games_inserted,
      gamesUpdated: row.games_updated,
      gamesSkipped: row.games_skipped,
      errorMessage: row.error_message,
      progress: row.progress,
      durationMs,
    };
  }
}
