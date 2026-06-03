import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '../../core/http.service';
import { RunRecorderService } from '../../core/run-recorder.service';
import { UpsertService } from '../../core/upsert.service';
import type { NormalizedGame } from '../../types/normalized-game';
import type { IngestProvider } from '../provider.token';
import { GAMEPIX_CONFIG } from './gamepix.config';
import type { GamePixFeedResponse, GamePixItem } from './gamepix.types';

function withWidth(url: string, w: number): string {
  try {
    const u = new URL(url);
    u.searchParams.set('w', String(w));
    return u.toString();
  } catch {
    return url;
  }
}

function normalize(item: GamePixItem): NormalizedGame {
  return {
    provider: 'gamepix',
    providerGameId: item.id,
    title: item.title,
    description: item.description || null,
    instructions: null,
    companyId: null,
    thumbnailUrl: item.image ? withWidth(item.image, 320) : null,
    embedUrl: item.url,
    width: item.width ?? null,
    height: item.height ?? null,
    orientation: item.orientation === 'landscape' || item.orientation === 'portrait'
      ? item.orientation
      : null,
    mobilePlatforms: ['ios', 'android'],
    desktopCompatible: true,
    providerPayload: item,
    categoryNames: item.category ? [item.category] : [],
    tagNames: [],
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

@Injectable()
export class GamePixProvider implements IngestProvider {
  private readonly logger = new Logger(GamePixProvider.name);

  constructor(
    private readonly http: HttpService,
    private readonly upsert: UpsertService,
    private readonly runRecorder: RunRecorderService,
  ) {}

  async run(runId: string, _input?: unknown): Promise<void> {
    const firstUrl =
      `${GAMEPIX_CONFIG.baseUrl}` +
      `?sid=${GAMEPIX_CONFIG.sid}` +
      `&pagination=${GAMEPIX_CONFIG.pageSize}` +
      `&page=1`;

    this.logger.log(`GamePix run ${runId} started`);

    let inserted = 0;
    let updated = 0;
    let skipped = 0;
    let feedError: string | null = null;

    try {
      let currentUrl: string | undefined = firstUrl;
      let pageNum = 0;
      let lastPage = 0;

      while (currentUrl) {
        const response: GamePixFeedResponse = await this.http.getJson<GamePixFeedResponse>(currentUrl);

        pageNum++;
        if (pageNum === 1 && response.last_page_url) {
          const m = /[?&]page=(\d+)/.exec(response.last_page_url);
          if (m?.[1]) lastPage = parseInt(m[1], 10);
        }

        let pageInserted = 0;
        let pageUpdated = 0;
        let pageSkipped = 0;

        for (const item of response.items) {
          if (!item.id || !item.url) {
            this.logger.warn(`Skipping malformed item (missing id or url)`);
            pageSkipped++;
            continue;
          }

          try {
            const result = await this.upsert.upsert(normalize(item));
            if (result.action === 'inserted') {
              pageInserted++;
            } else if (result.action === 'updated') {
              pageUpdated++;
            } else {
              pageSkipped++;
            }
          } catch (err) {
            this.logger.warn(
              `Skipping item ${item.id}: ${err instanceof Error ? err.message : String(err)}`,
            );
            pageSkipped++;
          }
        }

        inserted += pageInserted;
        updated += pageUpdated;
        skipped += pageSkipped;
        const progress = lastPage > 0 ? Math.round((pageNum / lastPage) * 100) : 0;
        try {
          await this.runRecorder.flushCounters(runId, pageInserted, pageUpdated, pageSkipped, progress);
        } catch (flushErr) {
          this.logger.warn(`Counter flush failed (page): ${flushErr instanceof Error ? flushErr.message : String(flushErr)}`);
        }

        currentUrl = response.next_url;
        if (currentUrl) await sleep(GAMEPIX_CONFIG.delayBetweenPagesMs);
      }
    } catch (err) {
      feedError = err instanceof Error ? err.message : String(err);
      this.logger.error(`GamePix run ${runId} failed: ${feedError}`);
    }

    if (feedError !== null) {
      await this.runRecorder.finishFailed(runId, feedError);
      return;
    }

    this.logger.log(
      `GamePix run ${runId} finished: ${inserted} inserted, ${updated} updated, ${skipped} skipped`,
    );
    await this.runRecorder.finishSuccess(runId);
  }
}
