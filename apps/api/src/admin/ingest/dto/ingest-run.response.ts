import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PROVIDER_NAMES, type ProviderName } from './start-run.dto';
import { RUN_STATUSES, type RunStatus } from './list-runs.query';

export class IngestRunResponse {
  @ApiProperty({ description: 'UUID of the ingest run', example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  id!: string;

  @ApiProperty({ enum: PROVIDER_NAMES })
  provider!: ProviderName;

  @ApiProperty({ enum: RUN_STATUSES })
  status!: RunStatus;

  @ApiPropertyOptional({ nullable: true })
  triggeredBy!: string | null;

  @ApiProperty({ format: 'date-time', example: '2025-01-15T12:00:00.000Z' })
  startedAt!: string;

  @ApiPropertyOptional({ nullable: true, format: 'date-time', example: '2025-01-15T12:00:00.000Z' })
  finishedAt!: string | null;

  @ApiProperty({ example: 42 })
  gamesInserted!: number;

  @ApiProperty({ example: 42 })
  gamesUpdated!: number;

  @ApiProperty({ example: 42 })
  gamesSkipped!: number;

  @ApiPropertyOptional({ nullable: true })
  errorMessage!: string | null;

  @ApiProperty({ description: 'Completion percentage (0-100). Updates during the run.', example: 42 })
  progress!: number;

  @ApiProperty({ description: 'Elapsed milliseconds. Uses now() if run is still in progress.' })
  durationMs!: number;
}

export class ListRunsResponse {
  @ApiProperty({ type: [IngestRunResponse] })
  data!: IngestRunResponse[];

  @ApiProperty({ example: 100 })
  total!: number;

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 50 })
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
