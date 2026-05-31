import { Injectable } from '@nestjs/common';
import type { IngestProvider } from '../provider.token';
import { RunRecorderService } from '../../core/run-recorder.service';

@Injectable()
export class GameDistributionProvider implements IngestProvider {
  constructor(private readonly runRecorder: RunRecorderService) {}

  async run(runId: string): Promise<void> {
    await this.runRecorder.finishFailed(runId, 'Not implemented');
  }
}
