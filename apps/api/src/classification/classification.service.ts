import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
  OnModuleInit,
} from '@nestjs/common';
import { createServiceClient, type Database, type KixuSupabaseClient } from '@kixu/db';
import { MappingGeneratorService } from './core/mapping-generator.service';
import { GameCalculatorService } from './core/game-calculator.service';
import { RunRecorderService } from './core/run-recorder.service';
import { StateService } from './core/state.service';
import type { ClassificationRunKind } from './dto/start-classification-run.dto';
import type { ListClassificationRunsQueryDto } from './dto/list-classification-runs.query';
import type {
  ClassificationRunResponse,
  ListClassificationRunsResponse,
} from './dto/classification-run.response';
import type { ClassificationStatusResponse } from './dto/classification-status.response';
import type { ListMappingsQueryDto } from './dto/list-mappings.query';
import type { ListMappingsResponse, MappingResponse } from './dto/mapping.response';
import type { MappingsSummaryResponse } from './dto/mappings-summary.response';

type ClassificationRunRow = Database['public']['Tables']['classification_runs']['Row'];

@Injectable()
export class ClassificationService implements OnModuleInit, OnApplicationBootstrap {
  private readonly logger = new Logger(ClassificationService.name);
  private supabase!: KixuSupabaseClient;

  constructor(
    private readonly runRecorder: RunRecorderService,
    private readonly mappingGenerator: MappingGeneratorService,
    private readonly gameCalculator: GameCalculatorService,
    private readonly state: StateService,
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

  // Runs after every onModuleInit, so RunRecorderService is ready.
  async onApplicationBootstrap(): Promise<void> {
    await this.runRecorder.markOrphanedAsFailed();
  }

  async startRun(kind: ClassificationRunKind, userId: string): Promise<string> {
    const existing = await this.runRecorder.findRunning();
    if (existing) {
      throw new ConflictException({ code: 'RUN_IN_PROGRESS', existingRunId: existing.id });
    }

    const runId = await this.runRecorder.createRun(kind, userId);

    void Promise.resolve().then(() => this.executeRun(kind, runId));

    return runId;
  }

  private async executeRun(kind: ClassificationRunKind, runId: string): Promise<void> {
    try {
      switch (kind) {
        case 'generate_incremental':
          await this.mappingGenerator.generateIncremental(runId);
          break;
        case 'generate_full':
          await this.mappingGenerator.generateFull(runId);
          break;
        case 'calculate':
          await this.gameCalculator.calculate(runId);
          break;
      }
    } catch (err) {
      this.logger.error(`Classification run ${runId} (${kind}) failed: ${err instanceof Error ? err.message : String(err)}`);
      await this.runRecorder.finishFailed(runId, err instanceof Error ? err.message : String(err));
    }
  }

  async listRuns(query: ListClassificationRunsQueryDto): Promise<ListClassificationRunsResponse> {
    const { page, limit } = query;
    const offset = (page - 1) * limit;

    let q = this.supabase
      .from('classification_runs')
      .select('*', { count: 'exact' })
      .order('started_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (query.kind) q = q.eq('kind', query.kind);
    if (query.status) q = q.eq('status', query.status);

    const { data, count, error } = await q;
    if (error) throw error;

    const rows = data ?? [];
    const names = await this.fetchDisplayNames(
      rows.map((r) => r.triggered_by).filter((id): id is string => id !== null),
    );

    return {
      data: rows.map((row) => this.toRunResponse(row, names)),
      total: count ?? 0,
      page,
      limit,
    };
  }

  async getRun(runId: string): Promise<ClassificationRunResponse> {
    const { data, error } = await this.supabase
      .from('classification_runs')
      .select('*')
      .eq('id', runId)
      .maybeSingle();

    if (error) throw error;
    if (!data) throw new NotFoundException(`Classification run ${runId} not found`);

    const names = data.triggered_by
      ? await this.fetchDisplayNames([data.triggered_by])
      : new Map<string, string>();

    return this.toRunResponse(data, names);
  }

  async getStatus(): Promise<ClassificationStatusResponse> {
    const [staleness, lastGenerate, lastCalculate, activeRun] = await Promise.all([
      this.state.getStaleness(),
      this.fetchLastRun(['generate_incremental', 'generate_full']),
      this.fetchLastRun(['calculate']),
      this.fetchActiveRun(),
    ]);

    return { ...staleness, lastGenerate, lastCalculate, activeRun };
  }

  async overrideTagMapping(tagId: string, categoryId: string | null): Promise<MappingResponse> {
    const { data: tag, error: tagError } = await this.supabase
      .from('tags')
      .select('id')
      .eq('id', tagId)
      .maybeSingle();
    if (tagError) throw tagError;
    if (!tag) throw new NotFoundException(`Tag ${tagId} not found`);

    if (categoryId) {
      const { data: category, error: catError } = await this.supabase
        .from('categories')
        .select('id')
        .eq('id', categoryId)
        .maybeSingle();
      if (catError) throw catError;
      if (!category) throw new BadRequestException(`Category ${categoryId} not found`);
    }

    const { error } = await this.supabase
      .from('category_tag_mappings')
      .upsert(
        { tag_id: tagId, category_id: categoryId, is_manual_override: true },
        { onConflict: 'tag_id' },
      );
    if (error) throw error;

    return this.fetchMapping(tagId);
  }

  async clearTagMapping(tagId: string): Promise<void> {
    const { error } = await this.supabase
      .from('category_tag_mappings')
      .delete()
      .eq('tag_id', tagId);
    if (error) throw error;
  }

  async getMappingsSummary(): Promise<MappingsSummaryResponse> {
    const { data, error } = await this.supabase.rpc('classification_mappings_summary');
    if (error) throw error;
    return data as unknown as MappingsSummaryResponse;
  }

  async listMappings(query: ListMappingsQueryDto): Promise<ListMappingsResponse> {
    const { page, limit } = query;
    const offset = (page - 1) * limit;

    if (query.unmappedOnly) {
      return this.listUnmappedTags(query, offset);
    }

    let q = this.supabase
      .from('category_tag_mappings')
      .select(
        'tag_id, category_id, is_manual_override, updated_at, tag:tags!inner(slug, name), category:categories(slug, name)',
        { count: 'exact' },
      )
      .order('updated_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (query.nullOnly) q = q.is('category_id', null);
    else if (query.categoryId) q = q.eq('category_id', query.categoryId);
    if (query.search) {
      const pattern = `%${query.search.replace(/[%_]/g, (m) => `\\${m}`)}%`;
      q = q.or(`slug.ilike.${pattern},name.ilike.${pattern}`, { referencedTable: 'tag' });
    }

    const { data, count, error } = await q;
    if (error) throw error;

    type Row = {
      tag_id: string;
      category_id: string | null;
      is_manual_override: boolean;
      updated_at: string;
      tag: { slug: string; name: string } | null;
      category: { slug: string; name: string } | null;
    };

    const rows = (data ?? []) as unknown as Row[];
    return {
      data: rows.map((row) => ({
        tagId: row.tag_id,
        tagSlug: row.tag?.slug ?? '',
        tagName: row.tag?.name ?? '',
        categoryId: row.category_id,
        categorySlug: row.category?.slug ?? null,
        categoryName: row.category?.name ?? null,
        isManualOverride: row.is_manual_override,
        updatedAt: row.updated_at,
      })),
      total: count ?? 0,
      page,
      limit,
    };
  }

  private async listUnmappedTags(query: ListMappingsQueryDto, offset: number): Promise<ListMappingsResponse> {
    let q = this.supabase
      .from('tags')
      .select('id, slug, name, category_tag_mappings!left(tag_id)', { count: 'exact' })
      .is('category_tag_mappings', null)
      .order('slug', { ascending: true })
      .range(offset, offset + query.limit - 1);

    if (query.search) {
      const pattern = `%${query.search.replace(/[%_]/g, (m) => `\\${m}`)}%`;
      q = q.or(`slug.ilike.${pattern},name.ilike.${pattern}`);
    }

    const { data, count, error } = await q;
    if (error) throw error;

    type Row = { id: string; slug: string; name: string };
    const rows = (data ?? []) as unknown as Row[];

    return {
      data: rows.map((row) => ({
        tagId: row.id,
        tagSlug: row.slug,
        tagName: row.name,
        categoryId: null,
        categorySlug: null,
        categoryName: null,
        isManualOverride: false,
        updatedAt: null,
      })),
      total: count ?? 0,
      page: query.page,
      limit: query.limit,
    };
  }

  private async fetchMapping(tagId: string): Promise<MappingResponse> {
    const { data, error } = await this.supabase
      .from('category_tag_mappings')
      .select('tag_id, category_id, is_manual_override, updated_at, tag:tags!inner(slug, name), category:categories(slug, name)')
      .eq('tag_id', tagId)
      .single();
    if (error) throw error;

    const row = data as unknown as {
      tag_id: string;
      category_id: string | null;
      is_manual_override: boolean;
      updated_at: string;
      tag: { slug: string; name: string } | null;
      category: { slug: string; name: string } | null;
    };

    return {
      tagId: row.tag_id,
      tagSlug: row.tag?.slug ?? '',
      tagName: row.tag?.name ?? '',
      categoryId: row.category_id,
      categorySlug: row.category?.slug ?? null,
      categoryName: row.category?.name ?? null,
      isManualOverride: row.is_manual_override,
      updatedAt: row.updated_at,
    };
  }

  private async fetchLastRun(kinds: ClassificationRunKind[]): Promise<ClassificationRunResponse | null> {
    const { data, error } = await this.supabase
      .from('classification_runs')
      .select('*')
      .in('kind', kinds)
      .order('started_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    const names = data.triggered_by ? await this.fetchDisplayNames([data.triggered_by]) : new Map<string, string>();
    return this.toRunResponse(data, names);
  }

  private async fetchActiveRun(): Promise<ClassificationRunResponse | null> {
    const { data, error } = await this.supabase
      .from('classification_runs')
      .select('*')
      .eq('status', 'running')
      .order('started_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    const names = data.triggered_by ? await this.fetchDisplayNames([data.triggered_by]) : new Map<string, string>();
    return this.toRunResponse(data, names);
  }

  private async fetchDisplayNames(userIds: string[]): Promise<Map<string, string>> {
    if (userIds.length === 0) return new Map();
    const { data } = await this.supabase
      .from('profiles')
      .select('id, display_name')
      .in('id', userIds);
    return new Map((data ?? []).map((p) => [p.id, p.display_name]));
  }

  private toRunResponse(
    row: ClassificationRunRow,
    displayNames: Map<string, string> = new Map(),
  ): ClassificationRunResponse {
    const startedAt = new Date(row.started_at).getTime();
    const finishedAt = row.finished_at ? new Date(row.finished_at).getTime() : Date.now();

    return {
      id: row.id,
      kind: row.kind as ClassificationRunResponse['kind'],
      status: row.status as ClassificationRunResponse['status'],
      triggeredBy: row.triggered_by ? (displayNames.get(row.triggered_by) ?? row.triggered_by) : null,
      startedAt: row.started_at,
      finishedAt: row.finished_at,
      tagsProcessed: row.tags_processed,
      tagsMapped: row.tags_mapped,
      tagsSkipped: row.tags_skipped,
      gamesProcessed: row.games_processed,
      gamesClassified: row.games_classified,
      gamesUnclassified: row.games_unclassified,
      errorMessage: row.error_message,
      durationMs: finishedAt - startedAt,
    };
  }
}
