import { Injectable, InternalServerErrorException, Logger, OnModuleInit } from '@nestjs/common';
import { createServiceClient, type KixuSupabaseClient } from '@kixu/db';
import { OpenAiService } from './openai.service';
import { RunRecorderService } from './run-recorder.service';
import { StateService } from './state.service';

const PAGE_SIZE = 1000;

interface TagRow {
  id: string;
  slug: string;
}

@Injectable()
export class MappingGeneratorService implements OnModuleInit {
  private readonly logger = new Logger(MappingGeneratorService.name);
  private supabase!: KixuSupabaseClient;

  constructor(
    private readonly openai: OpenAiService,
    private readonly runRecorder: RunRecorderService,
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

  async generateIncremental(runId: string): Promise<void> {
    const [allTags, mappedIds] = await Promise.all([this.fetchAllTags(), this.fetchMappedTagIds(false)]);
    const tags = allTags.filter((t) => !mappedIds.has(t.id));
    await this.run(runId, tags, 'generate_incremental');
  }

  async generateFull(runId: string): Promise<void> {
    const [allTags, manualIds] = await Promise.all([this.fetchAllTags(), this.fetchMappedTagIds(true)]);
    // Manual overrides are never re-mapped; skip them so we don't waste AI tokens.
    const tags = allTags.filter((t) => !manualIds.has(t.id));
    await this.run(runId, tags, 'generate_full');
  }

  private async run(runId: string, tags: TagRow[], kind: string): Promise<void> {
    this.logger.log(`${kind} starting: ${tags.length} tag(s) to map`);

    if (tags.length === 0) {
      await this.state.updateAfterMappingGeneration();
      await this.runRecorder.finishSuccess(runId);
      this.logger.log(`${kind} finished: nothing to map`);
      return;
    }

    const { categorySlugs, categorySlugToId } = await this.fetchCategories();
    const tagSlugToId = new Map(tags.map((t) => [t.slug, t.id]));
    const tagSlugs = tags.map((t) => t.slug);
    const batchSize = this.openai.batchSize;

    let processed = 0;
    let mapped = 0;
    let skipped = 0;

    for (let i = 0; i < tagSlugs.length; i += batchSize) {
      const batchIndex = Math.floor(i / batchSize);
      const batch = tagSlugs.slice(i, i + batchSize);

      let result: Record<string, string | null>;
      try {
        result = await this.openai.mapTagsToCategories(batch, categorySlugs);
      } catch (err) {
        skipped += batch.length;
        this.logger.warn(
          `${kind} batch ${batchIndex} failed (${batch.length} tags skipped): ${
            err instanceof Error ? err.message : String(err)
          }`,
        );
        await this.runRecorder.update(runId, {
          tags_processed: processed,
          tags_mapped: mapped,
          tags_skipped: skipped,
        });
        continue;
      }

      const rows = batch.map((slug) => {
        const categorySlug = result[slug] ?? null;
        const categoryId = categorySlug ? (categorySlugToId.get(categorySlug) ?? null) : null;
        if (categoryId) mapped += 1;
        return { tag_id: tagSlugToId.get(slug)!, category_id: categoryId };
      });

      const { error } = await this.supabase
        .from('category_tag_mappings')
        .upsert(rows, { onConflict: 'tag_id' });
      if (error) throw error;

      processed += batch.length;
      await this.runRecorder.update(runId, {
        tags_processed: processed,
        tags_mapped: mapped,
        tags_skipped: skipped,
      });
    }

    await this.state.updateAfterMappingGeneration();
    await this.runRecorder.finishSuccess(runId);
    this.logger.log(`${kind} finished: ${processed} processed, ${mapped} mapped, ${skipped} skipped`);
  }

  private async fetchCategories(): Promise<{
    categorySlugs: string[];
    categorySlugToId: Map<string, string>;
  }> {
    const { data, error } = await this.supabase.from('categories').select('id, slug');
    if (error) throw error;
    const rows = data ?? [];
    return {
      categorySlugs: rows.map((c) => c.slug),
      categorySlugToId: new Map(rows.map((c) => [c.slug, c.id])),
    };
  }

  private async fetchAllTags(): Promise<TagRow[]> {
    const rows: TagRow[] = [];
    for (let from = 0; ; from += PAGE_SIZE) {
      const { data, error } = await this.supabase
        .from('tags')
        .select('id, slug')
        .order('id', { ascending: true })
        .range(from, from + PAGE_SIZE - 1);
      if (error) throw error;
      const page = data ?? [];
      rows.push(...page);
      if (page.length < PAGE_SIZE) break;
    }
    return rows;
  }

  private async fetchMappedTagIds(manualOnly: boolean): Promise<Set<string>> {
    const ids = new Set<string>();
    for (let from = 0; ; from += PAGE_SIZE) {
      let q = this.supabase
        .from('category_tag_mappings')
        .select('tag_id')
        .order('tag_id', { ascending: true })
        .range(from, from + PAGE_SIZE - 1);
      if (manualOnly) q = q.eq('is_manual_override', true);

      const { data, error } = await q;
      if (error) throw error;
      const page = data ?? [];
      for (const row of page) ids.add(row.tag_id);
      if (page.length < PAGE_SIZE) break;
    }
    return ids;
  }
}
