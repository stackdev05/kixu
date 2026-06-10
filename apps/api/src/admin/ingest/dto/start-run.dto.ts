import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';

export const PROVIDER_NAMES = ['gamepix', 'gamedistribution', 'gamemonetize'] as const;
export type ProviderName = (typeof PROVIDER_NAMES)[number];

export class StartRunDto {
  @ApiProperty({ enum: PROVIDER_NAMES })
  @IsEnum(PROVIDER_NAMES)
  provider!: ProviderName;
}
