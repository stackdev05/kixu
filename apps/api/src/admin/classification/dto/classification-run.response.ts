import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CLASSIFICATION_RUN_KINDS, type ClassificationRunKind } from './start-classification-run.dto';
import {
  CLASSIFICATION_RUN_STATUSES,
  type ClassificationRunStatus,
} from './list-classification-runs.query';

export class ClassificationRunResponse {
  @ApiProperty({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  id!: string;

  @ApiProperty({ enum: CLASSIFICATION_RUN_KINDS })
  kind!: ClassificationRunKind;

  @ApiProperty({ enum: CLASSIFICATION_RUN_STATUSES })
  status!: ClassificationRunStatus;

  @ApiPropertyOptional({ nullable: true })
  triggeredBy!: string | null;

  @ApiProperty({ format: 'date-time' })
  startedAt!: string;

  @ApiPropertyOptional({ nullable: true, format: 'date-time' })
  finishedAt!: string | null;

  @ApiProperty({ example: 0 })
  tagsProcessed!: number;

  @ApiProperty({ example: 0 })
  tagsMapped!: number;

  @ApiProperty({ example: 0 })
  tagsSkipped!: number;

  @ApiProperty({ example: 0 })
  gamesProcessed!: number;

  @ApiProperty({ example: 0 })
  gamesClassified!: number;

  @ApiProperty({ example: 0 })
  gamesUnclassified!: number;

  @ApiPropertyOptional({ nullable: true })
  errorMessage!: string | null;

  @ApiProperty({ description: 'Elapsed milliseconds. Uses now() while still running.' })
  durationMs!: number;
}

export class ListClassificationRunsResponse {
  @ApiProperty({ type: [ClassificationRunResponse] })
  data!: ClassificationRunResponse[];

  @ApiProperty({ example: 100 })
  total!: number;

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 50 })
  limit!: number;
}

export class StartClassificationRunResponse {
  @ApiProperty()
  id!: string;

  @ApiProperty({ enum: CLASSIFICATION_RUN_KINDS })
  kind!: ClassificationRunKind;

  @ApiProperty({ enum: ['running'] })
  status!: 'running';
}
