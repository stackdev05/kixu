import { Injectable, Logger } from '@nestjs/common';
import type { IngestProvider } from '../provider.token';
import { UpsertService } from '../../core/upsert.service';
import { RunRecorderService } from '../../core/run-recorder.service';
import { CompaniesService } from '../../core/companies.service';
import { slugify } from '../../../lib/slug';
import type { NormalizedGame } from '../../types/normalized-game';
import type { GameDistributionInput, GameDistributionItem } from './gamedistribution.types';

const FLUSH_EVERY = 200;

@Injectable()
export class GameDistributionProvider implements IngestProvider {
  private readonly logger = new Logger(GameDistributionProvider.name);

  constructor(
    private readonly upsert: UpsertService,
    private readonly runRecorder: RunRecorderService,
    private readonly companies: CompaniesService,
  ) {}

  async run(runId: string, input?: unknown): Promise<void> {
    const typed = input as GameDistributionInput | undefined;
    if (!typed || !Array.isArray(typed.items)) {
      await this.runRecorder.finishFailed(runId, 'No input provided for GameDistribution ingest');
      return;
    }

    this.logger.log(`GameDistribution run ${runId} started — ${typed.items.length} items`);

    const cache = this.companies.createRunCache();

    let inserted = 0;
    let updated = 0;
    let skipped = 0;
    let feedError: string | null = null;

    try {
      let batchInserted = 0;
      let batchUpdated = 0;
      let batchSkipped = 0;
      let batchCount = 0;
      const totalItems = typed.items.length;

      const flushBatch = async (): Promise<void> => {
        inserted += batchInserted;
        updated += batchUpdated;
        skipped += batchSkipped;
        const progress = totalItems > 0 ? Math.round(((inserted + updated + skipped) / totalItems) * 100) : 0;
        try {
          await this.runRecorder.flushCounters(runId, batchInserted, batchUpdated, batchSkipped, progress);
        } catch (flushErr) {
          this.logger.warn(`Counter flush failed: ${flushErr instanceof Error ? flushErr.message : String(flushErr)}`);
        }
        batchInserted = 0;
        batchUpdated = 0;
        batchSkipped = 0;
        batchCount = 0;
      };

      for (const item of typed.items) {
        if (!isValidItem(item)) {
          this.logger.warn('Skipping item (missing required id, URL, or title)');
          batchSkipped++;
          batchCount++;
        } else {
          try {
            const companyId = await this.resolveCompanyId(cache, item.Developer);
            const result = await this.upsert.upsert(normalize(item, companyId));
            if (result.action === 'inserted') batchInserted++;
            else if (result.action === 'updated') batchUpdated++;
            else batchSkipped++;
          } catch (err) {
            this.logger.warn(`Skipping item ${item.Id}: ${err instanceof Error ? err.message : String(err)}`);
            batchSkipped++;
          }
          batchCount++;
        }

        if (batchCount >= FLUSH_EVERY) {
          await flushBatch();
        }
      }

      await flushBatch();
    } catch (err) {
      feedError = err instanceof Error ? err.message : String(err);
      this.logger.error(`GameDistribution run ${runId} failed: ${feedError}`);
    }

    if (feedError !== null) {
      await this.runRecorder.finishFailed(runId, feedError);
      return;
    }

    this.logger.log(`GameDistribution run ${runId} finished: ${inserted} inserted, ${updated} updated, ${skipped} skipped`);
    await this.runRecorder.finishSuccess(runId);
  }

  private async resolveCompanyId(
    cache: Map<string, string>,
    developer: string | undefined,
  ): Promise<string | null> {
    const trimmed = developer?.trim();
    if (!trimmed) return null;
    const slug = slugify(trimmed);
    if (!slug) return null;
    return this.companies.upsertAndGetId(cache, 'gamedistribution', slug, trimmed);
  }
}

function isValidItem(item: GameDistributionItem | undefined): item is GameDistributionItem {
  return !!item?.Id && !!item['Game URL'] && !!item.Title;
}

function selectThumbnail(assets: string[] | undefined): string | null {
  if (!assets || assets.length === 0) return null;
  return (
    assets.find((u) => u.includes('512x512')) ??
    assets.find((u) => u.includes('512x384')) ??
    assets.find((u) => /[-_?]512x\d+/.test(u)) ??
    assets[0] ??
    null
  );
}

function parseMobilePlatforms(mobileReady: string[] | undefined): ('ios' | 'android')[] {
  if (!mobileReady) return [];
  const out: ('ios' | 'android')[] = [];
  if (mobileReady.includes('For IOS')) out.push('ios');
  if (mobileReady.includes('For Android')) out.push('android');
  return out;
}

function inferOrientation(w: number | null, h: number | null): 'landscape' | 'portrait' | null {
  if (w === null || h === null) return null;
  return w >= h ? 'landscape' : 'portrait';
}

function normalize(item: GameDistributionItem, companyId: string | null): NormalizedGame {
  const width = typeof item.Width === 'number' ? item.Width : null;
  const height = typeof item.Height === 'number' ? item.Height : null;
  const categories = [...(item.Genres ?? []), ...(item.Gender ?? [])];

  return {
    provider: 'gamedistribution',
    providerGameId: item.Id,
    title: item.Title,
    description: item.Description?.trim() || null,
    instructions: item.Instructions?.trim() || null,
    companyId,
    thumbnailUrl: selectThumbnail(item.Assets),
    embedUrl: item['Game URL'],
    width,
    height,
    orientation: inferOrientation(width, height),
    mobilePlatforms: parseMobilePlatforms(item['Mobile Ready']),
    desktopCompatible: true,
    providerPayload: item,
    categoryNames: categories,
    tagNames: item.Tags ?? [],
  };
}
