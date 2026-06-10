import { ApiProperty } from '@nestjs/swagger';

export class MappingsSummaryResponse {
  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'number' },
    description: 'Count of tags mapped to each category, keyed by category id.',
  })
  byCategory!: Record<string, number>;

  @ApiProperty({ description: 'Tags the AI mapped to no category (category_id IS NULL).' })
  nullCount!: number;

  @ApiProperty({ description: 'Tags mapped to a non-null category.' })
  mappedCount!: number;

  @ApiProperty({ description: 'Total mapping rows.' })
  totalMappings!: number;

  @ApiProperty({ description: 'Tags with no mapping row yet.' })
  unmappedTagsCount!: number;
}
