import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class MappingResponse {
  @ApiProperty()
  tagId!: string;

  @ApiProperty()
  tagSlug!: string;

  @ApiProperty()
  tagName!: string;

  @ApiPropertyOptional({ nullable: true })
  categoryId!: string | null;

  @ApiPropertyOptional({ nullable: true })
  categorySlug!: string | null;

  @ApiPropertyOptional({ nullable: true })
  categoryName!: string | null;

  @ApiProperty()
  isManualOverride!: boolean;

  @ApiPropertyOptional({ nullable: true, format: 'date-time' })
  updatedAt!: string | null;
}

export class ListMappingsResponse {
  @ApiProperty({ type: [MappingResponse] })
  data!: MappingResponse[];

  @ApiProperty({ example: 100 })
  total!: number;

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 50 })
  limit!: number;
}
