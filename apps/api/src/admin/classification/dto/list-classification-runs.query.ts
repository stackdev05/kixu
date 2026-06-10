import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import { CLASSIFICATION_RUN_KINDS, type ClassificationRunKind } from './start-classification-run.dto';

export const CLASSIFICATION_RUN_STATUSES = ['running', 'success', 'partial', 'failed'] as const;
export type ClassificationRunStatus = (typeof CLASSIFICATION_RUN_STATUSES)[number];

export class ListClassificationRunsQueryDto {
  @ApiPropertyOptional({ enum: CLASSIFICATION_RUN_KINDS })
  @IsOptional()
  @IsEnum(CLASSIFICATION_RUN_KINDS)
  kind?: ClassificationRunKind;

  @ApiPropertyOptional({ enum: CLASSIFICATION_RUN_STATUSES })
  @IsOptional()
  @IsEnum(CLASSIFICATION_RUN_STATUSES)
  status?: ClassificationRunStatus;

  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 50;
}
