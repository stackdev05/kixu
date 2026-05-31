import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PROVIDER_NAMES, type ProviderName } from './start-run.dto';
import { RUN_STATUSES, type RunStatus } from './list-runs.query';

export class IngestRunResponse {
  @ApiProperty()
  id!: string;

  @ApiProperty({ enum: PROVIDER_NAMES })
  provider!: ProviderName;

  @ApiProperty({ enum: RUN_STATUSES })
  status!: RunStatus;

  @ApiProperty({ enum: ['manual', 'cron'] })
  trigger!: string;

  @ApiPropertyOptional({ nullable: true })
  triggeredBy!: string | null;

  @ApiProperty()
  startedAt!: string;

  @ApiPropertyOptional({ nullable: true })
  finishedAt!: string | null;

  @ApiProperty()
  gamesInserted!: number;

  @ApiProperty()
  gamesUpdated!: number;

  @ApiProperty()
  gamesSkipped!: number;

  @ApiPropertyOptional({ nullable: true })
  errorMessage!: string | null;

  @ApiProperty({ description: 'Elapsed milliseconds. Uses now() if run is still in progress.' })
  durationMs!: number;
}

export class ListRunsResponse {
  @ApiProperty({ type: [IngestRunResponse] })
  data!: IngestRunResponse[];

  @ApiProperty()
  total!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;
}

export class StartRunResponse {
  @ApiProperty()
  id!: string;

  @ApiProperty({ enum: PROVIDER_NAMES })
  provider!: ProviderName;

  @ApiProperty({ enum: ['running'] })
  status!: 'running';
}
