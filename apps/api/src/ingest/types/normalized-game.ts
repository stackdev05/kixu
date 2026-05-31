import type { ProviderName } from '../dto/start-run.dto';

export type NormalizedGame = {
  provider: ProviderName;
  providerGameId: string;
  title: string;
  description: string | null;
  instructions: string | null;
  developer: string | null;
  thumbnailUrl: string | null;
  embedUrl: string;
  width: number | null;
  height: number | null;
  orientation: 'landscape' | 'portrait' | 'both' | null;
  mobilePlatforms: ('ios' | 'android')[];
  desktopCompatible: boolean;
  providerPayload: unknown;
  categoryNames: string[];
  tagNames: string[];
};

export type UpsertResult =
  | { action: 'inserted'; gameId: string }
  | { action: 'updated'; gameId: string }
  | { action: 'skipped'; reason: string };
