import { Injectable, Logger } from '@nestjs/common';
import { decode as heDecode } from 'he';
import { GAMEMONETIZE_CONFIG } from './gamemonetize.config';
import type { GameMonetizeFeed, GameMonetizeItem } from './gamemonetize.types';
import type { IngestProvider } from '../provider.token';
import { HttpService } from '../../core/http.service';
import { UpsertService } from '../../core/upsert.service';
import { RunRecorderService } from '../../core/run-recorder.service';
import type { NormalizedGame } from '../../types/normalized-game';

const FLUSH_EVERY = 500;

@Injectable()
export class GameMonetizeProvider implements IngestProvider {
  private readonly logger = new Logger(GameMonetizeProvider.name);

  constructor(
    private readonly http: HttpService,
    private readonly upsert: UpsertService,
    private readonly runRecorder: RunRecorderService,
  ) {}

  async run(runId: string, _input?: unknown): Promise<void> {
    this.logger.log(`GameMonetize run ${runId} started`);

    let inserted = 0, updated = 0, skipped = 0;
    let feedError: string | null = null;

    try {
      const feed = await this.http.getJson<GameMonetizeFeed>(GAMEMONETIZE_CONFIG.feedUrl, {
        timeoutMs: GAMEMONETIZE_CONFIG.timeoutMs,
      });

      let batchInserted = 0, batchUpdated = 0, batchSkipped = 0;
      let batchCount = 0;

      const flushBatch = async (): Promise<void> => {
        try {
          if (batchInserted > 0) await this.runRecorder.incrementInserted(runId, batchInserted);
          if (batchUpdated > 0) await this.runRecorder.incrementUpdated(runId, batchUpdated);
          if (batchSkipped > 0) await this.runRecorder.incrementSkipped(runId, batchSkipped);
        } catch (flushErr) {
          this.logger.warn(`Counter flush failed (batch): ${flushErr instanceof Error ? flushErr.message : String(flushErr)}`);
        }
        inserted += batchInserted; updated += batchUpdated; skipped += batchSkipped;
        batchInserted = 0; batchUpdated = 0; batchSkipped = 0; batchCount = 0;
      };

      for (const item of feed) {
        if (!item.id || !item.url || !item.title) {
          this.logger.warn(
            `Skipping item (missing required field): id=${item.id ?? ''} url=${item.url ?? ''} title=${item.title ?? ''}`,
          );
          batchSkipped++;
          batchCount++;
        } else {
          try {
            const result = await this.upsert.upsert(normalize(item));
            if (result.action === 'inserted') batchInserted++;
            else if (result.action === 'updated') batchUpdated++;
            else batchSkipped++;
          } catch (err) {
            this.logger.warn(
              `Skipping item ${item.id}: ${err instanceof Error ? err.message : String(err)}`,
            );
            batchSkipped++;
          }
          batchCount++;
        }

        if (batchCount >= FLUSH_EVERY) {
          await flushBatch();
        }
      }

      await flushBatch(); // flush remaining items (no-op if last batch was already flushed)
    } catch (err) {
      feedError = err instanceof Error ? err.message : String(err);
      this.logger.error(`GameMonetize run ${runId} failed: ${feedError}`);
    }

    if (feedError !== null) {
      await this.runRecorder.finishFailed(runId, feedError);
      return;
    }

    this.logger.log(
      `GameMonetize run ${runId} finished: ${inserted} inserted, ${updated} updated, ${skipped} skipped`,
    );
    await this.runRecorder.finishSuccess(runId);
  }
}

function normalize(item: GameMonetizeItem): NormalizedGame {
  const width = parseIntOrNull(item.width);
  const height = parseIntOrNull(item.height);
  const orientation = inferOrientation(width, height);

  return {
    provider: 'gamemonetize',
    providerGameId: item.id,
    title: decode(item.title),
    description: nullIfEmpty(decode(item.description)),
    instructions: nullIfEmpty(decode(item.instructions)),
    developer: null,
    thumbnailUrl: item.thumb || null,
    embedUrl: item.url,
    width,
    height,
    orientation,
    mobilePlatforms: ['ios', 'android'],
    desktopCompatible: true,
    providerPayload: item,
    categoryNames: item.category ? [item.category] : [],
    tagNames: parseTags(item.tags),
  };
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
  return (raw ?? '').split(',').map(t => t.trim()).filter(Boolean);
}
