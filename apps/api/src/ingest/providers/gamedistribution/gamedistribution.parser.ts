import { BadRequestException } from '@nestjs/common';
import type { GameDistributionInput, GameDistributionItem } from './gamedistribution.types';

type RawFile = {
  segments?: Array<{ hits?: unknown[] }>;
};

export function parseGameDistributionFile(raw: string): GameDistributionInput {
  let parsed: RawFile;
  try {
    parsed = JSON.parse(raw) as RawFile;
  } catch {
    throw new BadRequestException('Uploaded file is not valid JSON');
  }

  if (!Array.isArray(parsed.segments)) {
    throw new BadRequestException('Expected a "segments" array at the top level');
  }

  const seen = new Set<string>();
  const items: GameDistributionItem[] = [];

  for (const segment of parsed.segments) {
    if (!Array.isArray(segment.hits)) continue;
    for (const hit of segment.hits) {
      const item = hit as GameDistributionItem;
      if (!item?.Id || seen.has(item.Id)) continue;
      seen.add(item.Id);
      items.push(item);
    }
  }

  return { items };
}
