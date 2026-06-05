import { Injectable, InternalServerErrorException, Logger, OnModuleInit } from '@nestjs/common';
import OpenAI from 'openai';
import { z } from 'zod';

const MODEL = 'gpt-4.1';
const BATCH_SIZE = 200;
const MAX_RETRIES = 1;
const RETRY_DELAY_MS = 2000;

const SYSTEM_PROMPT = `You map game tags to categories. For each input tag, assign it to exactly one of the provided category slugs, OR to null if no category fits.
Tags like year markers ("2026-games"), generic descriptors ("fun", "amazing", "cool"), developer names, or franchise references should map to null.
Use only the exact category slugs from the provided list. Do not invent or modify slugs.
Return JSON: { "mappings": { "tag-slug": "category-slug-or-null", ... } }
Every input tag must appear as a key in mappings.`;

const MappingResponseSchema = z.object({
  mappings: z.record(z.string(), z.string().nullable()),
});

@Injectable()
export class OpenAiService implements OnModuleInit {
  private readonly logger = new Logger(OpenAiService.name);
  private client!: OpenAI;

  get batchSize(): number {
    return BATCH_SIZE;
  }

  onModuleInit(): void {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new InternalServerErrorException('Missing OPENAI_API_KEY env var.');
    }
    this.client = new OpenAI({ apiKey });
  }

  /**
   * Maps each tag slug to a category slug or null. Input is chunked into
   * BATCH_SIZE requests; the returned record merges every chunk.
   */
  async mapTagsToCategories(
    tagSlugs: string[],
    categorySlugs: string[],
  ): Promise<Record<string, string | null>> {
    const categorySet = new Set(categorySlugs);
    const result: Record<string, string | null> = {};

    for (let i = 0; i < tagSlugs.length; i += BATCH_SIZE) {
      const chunk = tagSlugs.slice(i, i + BATCH_SIZE);
      const mapped = await this.mapChunk(chunk, categorySlugs, categorySet);
      Object.assign(result, mapped);
    }

    return result;
  }

  private async mapChunk(
    tagSlugs: string[],
    categorySlugs: string[],
    categorySet: Set<string>,
  ): Promise<Record<string, string | null>> {
    const raw = await this.requestWithRetry(tagSlugs, categorySlugs);
    const parsed = MappingResponseSchema.parse(JSON.parse(raw));

    const result: Record<string, string | null> = {};
    for (const slug of tagSlugs) {
      if (!(slug in parsed.mappings)) {
        throw new Error(`OpenAI response missing mapping for tag "${slug}"`);
      }
      const category = parsed.mappings[slug] ?? null;
      if (category !== null && !categorySet.has(category)) {
        this.logger.warn(`OpenAI returned unknown category "${category}" for tag "${slug}"; treating as null`);
        result[slug] = null;
      } else {
        result[slug] = category;
      }
    }
    return result;
  }

  private async requestWithRetry(tagSlugs: string[], categorySlugs: string[]): Promise<string> {
    const userPrompt = `Categories: ${JSON.stringify(categorySlugs)}\nTags to map: ${JSON.stringify(tagSlugs)}`;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      try {
        const completion = await this.client.chat.completions.create({
          model: MODEL,
          temperature: 0,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: userPrompt },
          ],
        });
        const content = completion.choices[0]?.message?.content;
        if (!content) throw new Error('OpenAI returned an empty response');
        return content;
      } catch (err) {
        if (attempt < MAX_RETRIES) {
          this.logger.warn(`OpenAI request failed (attempt ${attempt + 1}), retrying in ${RETRY_DELAY_MS}ms`);
          await this.delay(RETRY_DELAY_MS);
          continue;
        }
        throw err;
      }
    }
    throw new Error('OpenAI request failed after retries');
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
