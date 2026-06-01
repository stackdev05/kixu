// Placeholder — raw API response types added in KIX-P2-08
export type GameDistributionRawGame = Record<string, unknown>;

export interface GameDistributionItem {
  Id: string;
  Title: string;
  'Game URL': string;
  Description?: string;
  Instructions?: string;
  Developer?: string;
  Assets?: string[];
  Width?: number;
  Height?: number;
  Genres?: string[];
  Gender?: string[];
  Tags?: string[];
  'Mobile Ready'?: string[];
  [key: string]: unknown;
}

export interface GameDistributionInput {
  items: GameDistributionItem[];
}
