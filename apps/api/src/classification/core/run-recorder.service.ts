import { Injectable, InternalServerErrorException, Logger, OnModuleInit } from '@nestjs/common';
import { createServiceClient, type Database, type KixuSupabaseClient } from '@kixu/db';
import type { ClassificationRunKind } from '../dto/start-classification-run.dto';

type RunUpdate = Database['public']['Tables']['classification_runs']['Update'];

export type RunCounters = Partial<
  Pick<
    RunUpdate,
    | 'tags_processed'
    | 'tags_mapped'
    | 'tags_skipped'
    | 'games_processed'
    | 'games_classified'
    | 'games_unclassified'
  >
>;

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

  async createRun(kind: ClassificationRunKind, triggeredBy: string | null): Promise<string> {
    const { data, error } = await this.supabase
      .from('classification_runs')
      .insert({ kind, triggered_by: triggeredBy })
      .select('id')
      .single();

    if (error) throw error;
    return data.id;
  }

  async update(runId: string, fields: RunCounters): Promise<void> {
    const { error } = await this.supabase
      .from('classification_runs')
      .update(fields)
      .eq('id', runId);
    if (error) throw error;
  }

  async finishSuccess(runId: string): Promise<void> {
    const { data, error: fetchError } = await this.supabase
      .from('classification_runs')
      .select('tags_skipped')
      .eq('id', runId)
      .single();

    if (fetchError) throw fetchError;

    const status = (data.tags_skipped ?? 0) > 0 ? 'partial' : 'success';

    const { error } = await this.supabase
      .from('classification_runs')
      .update({ status, finished_at: new Date().toISOString() })
      .eq('id', runId);

    if (error) throw error;
  }

  async finishFailed(runId: string, errorMessage: string): Promise<void> {
    const { error } = await this.supabase
      .from('classification_runs')
      .update({
        status: 'failed',
        finished_at: new Date().toISOString(),
        error_message: errorMessage,
      })
      .eq('id', runId);

    if (error) this.logger.error(`Failed to mark run ${runId} as failed: ${error.message}`);
  }

  async findRunning(kind?: ClassificationRunKind): Promise<{ id: string } | null> {
    let q = this.supabase
      .from('classification_runs')
      .select('id')
      .eq('status', 'running')
      .limit(1);
    if (kind) q = q.eq('kind', kind);

    const { data, error } = await q.maybeSingle();
    if (error) throw error;
    return data ?? null;
  }

  async markOrphanedAsFailed(): Promise<number> {
    const { data, error } = await this.supabase
      .from('classification_runs')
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
      this.logger.warn(`Marked ${count} orphaned classification run(s) as failed.`);
    }
    return count;
  }
}
