import { Injectable, InternalServerErrorException, OnModuleInit } from '@nestjs/common';
import { createServiceClient, type Database, type KixuSupabaseClient } from '@kixu/db';
import type { StalenessReport } from '../dto/classification-status.response';

type ClassificationState = Database['public']['Tables']['classification_state']['Row'];

@Injectable()
export class StateService implements OnModuleInit {
  private supabase!: KixuSupabaseClient;

  onModuleInit(): void {
    const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new InternalServerErrorException(
        'Missing Supabase env vars (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY).',
      );
    }
    this.supabase = createServiceClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  }

  async read(): Promise<ClassificationState> {
    const { data, error } = await this.supabase
      .from('classification_state')
      .select('*')
      .eq('id', 1)
      .single();
    if (error) throw error;
    return data;
  }

  async updateAfterMappingGeneration(): Promise<void> {
    const totalCategories = await this.count('categories');
    const { error } = await this.supabase
      .from('classification_state')
      .update({
        last_mapping_generated_at: new Date().toISOString(),
        categories_count_at_last_mapping: totalCategories,
      })
      .eq('id', 1);
    if (error) throw error;
  }

  async updateAfterCalculation(): Promise<void> {
    const totalMappings = await this.count('category_tag_mappings');
    const { error } = await this.supabase
      .from('classification_state')
      .update({
        last_calculation_run_at: new Date().toISOString(),
        mappings_count_at_last_calc: totalMappings,
      })
      .eq('id', 1);
    if (error) throw error;
  }

  async getStaleness(): Promise<StalenessReport> {
    const [state, totalTags, totalCategories, totalMappings, totalGames, totalGamesClassified] =
      await Promise.all([
        this.read(),
        this.count('tags'),
        this.count('categories'),
        this.count('category_tag_mappings'),
        this.count('games'),
        this.countPrimaryClassifiedGames(),
      ]);

    const mappingChangedSinceCalculation =
      totalMappings !== state.mappings_count_at_last_calc ||
      this.isAfter(state.last_mapping_generated_at, state.last_calculation_run_at);

    return {
      unmappedTagsCount: totalTags - totalMappings,
      categoriesChangedSinceMapping: totalCategories !== state.categories_count_at_last_mapping,
      mappingChangedSinceCalculation,
      totalTags,
      totalCategories,
      totalMappings,
      totalGamesClassified,
      totalGamesUnclassified: totalGames - totalGamesClassified,
    };
  }

  private async count(
    table: 'tags' | 'categories' | 'category_tag_mappings' | 'games',
  ): Promise<number> {
    const { count, error } = await this.supabase
      .from(table)
      .select('*', { count: 'exact', head: true });
    if (error) throw error;
    return count ?? 0;
  }

  private async countPrimaryClassifiedGames(): Promise<number> {
    const { count, error } = await this.supabase
      .from('games_categories')
      .select('game_id', { count: 'exact', head: true })
      .eq('is_primary', true);
    if (error) throw error;
    return count ?? 0;
  }

  private isAfter(a: string | null, b: string | null): boolean {
    if (!a) return false;
    if (!b) return true;
    return new Date(a).getTime() > new Date(b).getTime();
  }
}
