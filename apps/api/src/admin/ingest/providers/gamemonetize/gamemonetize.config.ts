import developersData from './developers.json';

export const GAMEMONETIZE_CONFIG = {
  feedUrlBase: 'https://gamemonetize.com/feed.php?format=0',
  timeoutMs: 120_000,
  parallelism: 3,
  requestDelayMs: 30_000,
  // Backoff applied only on HTTP 429; warn and skip the developer once exhausted.
  rateLimitRetryDelaysMs: [60_000, 60_000],
} as const;

export const GAMEMONETIZE_DEVELOPERS: ReadonlyArray<{ slug: string; name: string }> =
  developersData;
