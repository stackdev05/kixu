import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PROVIDER_NAMES, type ProviderName } from '../../ingest/dto/start-run.dto';
import { RUN_STATUSES, type RunStatus } from '../../ingest/dto/list-runs.query';

export class DashboardGamesStats {
  @ApiProperty({ example: 120 })
  published!: number;

  @ApiProperty({ example: 34 })
  drafts!: number;

  @ApiProperty({ example: 8 })
  rejected!: number;

  @ApiProperty({ example: 162 })
  total!: number;
}

export class DashboardProviderStats {
  @ApiProperty({ enum: PROVIDER_NAMES })
  provider!: ProviderName;

  @ApiProperty({ example: 80 })
  gameCount!: number;

  @ApiPropertyOptional({
    nullable: true,
    format: 'date-time',
    description: 'ISO timestamp of the most recent run regardless of status.',
    example: '2025-01-15T12:00:00.000Z',
  })
  lastRunAt!: string | null;

  @ApiPropertyOptional({ nullable: true, enum: RUN_STATUSES })
  lastRunStatus!: RunStatus | null;
}

export class DashboardStatsResponse {
  @ApiProperty({ type: DashboardGamesStats })
  games!: DashboardGamesStats;

  @ApiProperty({ type: [DashboardProviderStats] })
  providers!: DashboardProviderStats[];
}
