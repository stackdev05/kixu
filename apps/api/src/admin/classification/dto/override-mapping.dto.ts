import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsUUID, ValidateIf } from 'class-validator';

export class OverrideMappingDto {
  @ApiProperty({ type: String, nullable: true, description: 'Target category, or null to mark the tag unmappable.' })
  @ValidateIf((_, value) => value !== null)
  @IsOptional()
  @IsUUID()
  categoryId!: string | null;
}
