import { Injectable, Logger } from '@nestjs/common';
import { decode as heDecode } from 'he';
import { GAMEMONETIZE_CONFIG, GAMEMONETIZE_COMPANIES } from './gamemonetize.config';
import type { GameMonetizeItem } from './gamemonetize.types';
import type { IngestProvider } from '../provider.token';
import { HttpService, HttpStatusError } from '../../core/http.service';
import { UpsertService } from '../../core/upsert.service';
import { RunRecorderService } from '../../core/run-recorder.service';
import { CompaniesService } from '../../core/companies.service';
import type { NormalizedGame } from '../../types/normalized-game';

interface CompanyEntry {
  slug: string;
  name: string;
  companyId: string;
}

@Injectable()
export class GameMonetizeProvider implements IngestProvider {
  private readonly logger = new Logger(GameMonetizeProvider.name);

  constructor(
    private readonly http: HttpService,
    private readonly upsert: UpsertService,
    private readonly runRecorder: RunRecorderService,
    private readonly companies: CompaniesService,
  ) {}

  async run(runId: string): Promise<void> {
    const cache = this.companies.createRunCache();

    try {
      const entries = await this.upsertAllCompanies(cache);
      const { parallelism, requestDelayMs, timeoutMs } = GAMEMONETIZE_CONFIG;
      this.logger.log(
        `GameMonetize run ${runId} started — ${entries.length} companies, parallelism ${parallelism}, delay ${requestDelayMs}ms, timeout ${timeoutMs}ms`,
      );

      // The feed rate-limits (429) under load; tune parallelism/delay via env to taste.
      const queue = [...entries];
      const totalCompanies = entries.length;
      let processedCompanies = 0;
      const worker = async (): Promise<void> => {
        for (let entry = queue.shift(); entry !== undefined; entry = queue.shift()) {
          const counts = await this.processCompany(entry);
          processedCompanies++;
          const progress = totalCompanies > 0 ? Math.round((processedCompanies / totalCompanies) * 100) : 0;
          try {
            await this.runRecorder.flushCounters(runId, counts.inserted, counts.updated, counts.skipped, progress);
          } catch (flushErr) {
            this.logger.warn(`Counter flush failed: ${flushErr instanceof Error ? flushErr.message : String(flushErr)}`);
          }
          if (requestDelayMs > 0 && queue.length > 0) await sleep(requestDelayMs);
        }
      };
      const workerCount = Math.min(parallelism, queue.length) || 1;
      await Promise.all(Array.from({ length: workerCount }, worker));

      await this.runRecorder.finishSuccess(runId);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.error(`GameMonetize run ${runId} failed: ${message}`);
      await this.runRecorder.finishFailed(runId, message);
    }
  }

  private async upsertAllCompanies(cache: Map<string, string>): Promise<CompanyEntry[]> {
    const out: CompanyEntry[] = [];
    for (const raw of GAMEMONETIZE_COMPANIES) {
      const slug = raw.slug.trim().toLowerCase();
      if (!slug) continue;
      const name = raw.name?.trim() || slug;
      const companyId = await this.companies.upsertAndGetId(cache, 'gamemonetize', slug, name);
      out.push({ slug, name, companyId });
    }
    return out;
  }

  private async processCompany(entry: CompanyEntry): Promise<{ inserted: number; updated: number; skipped: number }> {
    const items = await this.fetchFeed(entry.slug);
    if (items === null) return { inserted: 0, updated: 0, skipped: 0 };
    if (!Array.isArray(items)) {
      this.logger.warn(`Company ${entry.slug} returned non-array response`);
      return { inserted: 0, updated: 0, skipped: 0 };
    }

    let inserted = 0;
    let updated = 0;
    let skipped = 0;

    for (const item of items) {
      try {
        if (!item?.id || !item?.url || !item?.title) {
          skipped++;
          continue;
        }
        const result = await this.upsert.upsert(normalize(item, entry.companyId));
        if (result.action === 'inserted') inserted++;
        else if (result.action === 'updated') updated++;
        else skipped++;
      } catch {
        skipped++;
      }
    }

    this.logger.log(`Company ${entry.slug}: ${inserted} inserted, ${updated} updated, ${skipped} skipped`);
    return { inserted, updated, skipped };
  }

  // Returns null when the feed could not be fetched (logged and skipped).
  private async fetchFeed(slug: string): Promise<GameMonetizeItem[] | null> {
    const url = `${GAMEMONETIZE_CONFIG.feedUrlBase}&company=${encodeURIComponent(slug)}`;

    for (let attempt = 0; ; attempt++) {
      try {
        return await this.http.getJson<GameMonetizeItem[]>(url, {
          timeoutMs: GAMEMONETIZE_CONFIG.timeoutMs,
        });
      } catch (err) {
        const retryDelay =
          err instanceof HttpStatusError && err.status === 429
            ? GAMEMONETIZE_CONFIG.rateLimitRetryDelaysMs[attempt]
            : undefined;
        if (retryDelay !== undefined) {
          this.logger.warn(`Company ${slug} rate-limited (429); retrying in ${retryDelay / 1000}s`);
          await sleep(retryDelay);
          continue;
        }
        this.logger.warn(
          `Company ${slug} failed to fetch: ${err instanceof Error ? err.message : String(err)}`,
        );
        return null;
      }
    }
  }

}

function normalize(item: GameMonetizeItem, companyId: string): NormalizedGame {
  const width = parseIntOrNull(item.width);
  const height = parseIntOrNull(item.height);

  return {
    provider: 'gamemonetize',
    providerGameId: item.id,
    title: decode(item.title),
    description: nullIfEmpty(decode(item.description)),
    instructions: nullIfEmpty(decode(item.instructions)),
    companyId,
    thumbnailUrl: item.thumb || null,
    embedUrl: item.url,
    width,
    height,
    orientation: inferOrientation(width, height),
    mobilePlatforms: ['ios', 'android'],
    desktopCompatible: true,
    providerPayload: item,
    categoryNames: item.category ? [item.category] : [],
    tagNames: parseTags(item.tags),
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function decode(s: string): string {
  return heDecode(s ?? '');
}

function nullIfEmpty(s: string): string | null {
  return s.trim() === '' ? null : s;
}

function parseIntOrNull(s: string | undefined): number | null {
  const n = parseInt(s ?? '', 10);
  return isNaN(n) ? null : n;
}

function inferOrientation(w: number | null, h: number | null): 'landscape' | 'portrait' | null {
  if (w === null || h === null) return null;
  return w >= h ? 'landscape' : 'portrait';
}

function parseTags(raw: string): string[] {
  return (raw ?? '').split(',').map((t) => t.trim()).filter(Boolean);
}
