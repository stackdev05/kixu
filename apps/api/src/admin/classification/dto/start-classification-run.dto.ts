import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';

export const CLASSIFICATION_RUN_KINDS = [
  'generate_incremental',
  'generate_full',
  'calculate',
] as const;
export type ClassificationRunKind = (typeof CLASSIFICATION_RUN_KINDS)[number];

export class StartClassificationRunDto {
  @ApiProperty({ enum: CLASSIFICATION_RUN_KINDS })
  @IsEnum(CLASSIFICATION_RUN_KINDS)
  kind!: ClassificationRunKind;
}
