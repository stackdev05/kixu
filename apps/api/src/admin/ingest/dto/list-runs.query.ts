import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import { PROVIDER_NAMES, type ProviderName } from './start-run.dto';

export const RUN_STATUSES = ['running', 'success', 'partial', 'failed'] as const;
export type RunStatus = (typeof RUN_STATUSES)[number];

export class ListRunsQueryDto {
  @ApiPropertyOptional({ enum: PROVIDER_NAMES })
  @IsOptional()
  @IsEnum(PROVIDER_NAMES)
  provider?: ProviderName;

  @ApiPropertyOptional({ enum: RUN_STATUSES })
  @IsOptional()
  @IsEnum(RUN_STATUSES)
  status?: RunStatus;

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
