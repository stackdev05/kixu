import { Injectable, InternalServerErrorException, Logger, OnModuleInit } from '@nestjs/common';
import { createServiceClient, type KixuSupabaseClient } from '@kixu/db';
import { RunRecorderService } from './run-recorder.service';
import { StateService } from './state.service';

interface RecalculateResult {
  gamesProcessed: number;
  gamesClassified: number;
  gamesUnclassified: number;
}

@Injectable()
export class GameCalculatorService implements OnModuleInit {
  private readonly logger = new Logger(GameCalculatorService.name);
  private supabase!: KixuSupabaseClient;

  constructor(
    private readonly runRecorder: RunRecorderService,
    private readonly state: StateService,
  ) {}

  onModuleInit(): void {
    const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new InternalServerErrorException(
        'Missing Supabase env vars (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY).',
      );
    }
    this.supabase = createServiceClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  }

  async calculate(runId: string): Promise<void> {
    this.logger.log('calculate starting');

    const { data, error } = await this.supabase.rpc('recalculate_game_categories');
    if (error) throw error;

    const result = data as unknown as RecalculateResult;

    await this.runRecorder.update(runId, {
      games_processed: result.gamesProcessed,
      games_classified: result.gamesClassified,
      games_unclassified: result.gamesUnclassified,
    });
    await this.state.updateAfterCalculation();
    await this.runRecorder.finishSuccess(runId);

    this.logger.log(
      `calculate finished: ${result.gamesClassified}/${result.gamesProcessed} games classified`,
    );
  }
}
