import { Injectable, InternalServerErrorException, Logger, OnModuleInit } from '@nestjs/common';
import { createServiceClient, type KixuSupabaseClient } from '@kixu/db';

type CounterColumn = 'games_inserted' | 'games_updated' | 'games_skipped';

@Injectable()
export class RunRecorderService implements OnModuleInit {
  private readonly logger = new Logger(RunRecorderService.name);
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

  async createRun(
    provider: string,
    triggeredBy: string | null,
  ): Promise<string> {
    const { data, error } = await this.supabase
      .from('ingest_runs')
      .insert({ provider, triggered_by: triggeredBy })
      .select('id')
      .single();

    if (error) throw error;
    return data.id;
  }

  async flushCounters(runId: string, inserted: number, updated: number, skipped: number, progress: number): Promise<void> {
    type FlushRpc = (fn: string, args: Record<string, unknown>) => Promise<{ data: null; error: { message: string } | null }>;
    const { error } = await (this.supabase.rpc as unknown as FlushRpc)('flush_ingest_counters', {
      p_run_id: runId,
      p_inserted: inserted,
      p_updated: updated,
      p_skipped: skipped,
      p_progress: Math.min(100, Math.max(0, Math.round(progress))),
    });
    if (error) throw error;
  }

  async incrementInserted(runId: string, n = 1): Promise<void> {
    await this.addToCounter(runId, 'games_inserted', n);
  }

  async incrementUpdated(runId: string, n = 1): Promise<void> {
    await this.addToCounter(runId, 'games_updated', n);
  }

  async incrementSkipped(runId: string, n = 1): Promise<void> {
    await this.addToCounter(runId, 'games_skipped', n);
  }

  async finishSuccess(runId: string): Promise<void> {
    const { data, error: fetchError } = await this.supabase
      .from('ingest_runs')
      .select('games_skipped')
      .eq('id', runId)
      .single();

    if (fetchError) throw fetchError;

    const status = (data.games_skipped ?? 0) > 0 ? 'partial' : 'success';

    const { error } = await this.supabase
      .from('ingest_runs')
      .update({ status, finished_at: new Date().toISOString() })
      .eq('id', runId);

    if (error) throw error;
  }

  async finishFailed(runId: string, errorMessage: string): Promise<void> {
    const { error } = await this.supabase
      .from('ingest_runs')
      .update({
        status: 'failed',
        finished_at: new Date().toISOString(),
        error_message: errorMessage,
      })
      .eq('id', runId);

    if (error) this.logger.error(`Failed to mark run ${runId} as failed: ${error.message}`);
  }

  async markOrphanedAsFailed(): Promise<number> {
    const { data, error } = await this.supabase
      .from('ingest_runs')
      .update({
        status: 'failed',
        error_message: 'Run interrupted (API restart)',
        finished_at: new Date().toISOString(),
      })
      .eq('status', 'running')
      .select('id');

    if (error) {
      this.logger.error(`Orphan cleanup failed: ${error.message}`);
      return 0;
    }

    const count = data?.length ?? 0;
    if (count > 0) {
      this.logger.warn(`Marked ${count} orphaned ingest run(s) as failed.`);
    }
    return count;
  }

  private async addToCounter(runId: string, column: CounterColumn, n: number): Promise<void> {
    const { error } = await this.supabase.rpc('increment_ingest_counter', {
      p_run_id: runId,
      p_col: column,
      p_amount: n,
    });
    if (error) throw error;
  }
}
