import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ClassificationRunResponse } from './classification-run.response';

export class StalenessReport {
  @ApiProperty({ description: 'Tags with no row in category_tag_mappings.' })
  unmappedTagsCount!: number;

  @ApiProperty({ description: 'Category count differs from the last mapping generation.' })
  categoriesChangedSinceMapping!: boolean;

  @ApiProperty({ description: 'Mappings changed since the last calculate run.' })
  mappingChangedSinceCalculation!: boolean;

  @ApiProperty()
  totalTags!: number;

  @ApiProperty()
  totalCategories!: number;

  @ApiProperty()
  totalMappings!: number;

  @ApiProperty()
  totalGamesClassified!: number;

  @ApiProperty()
  totalGamesUnclassified!: number;
}

export class ClassificationStatusResponse extends StalenessReport {
  @ApiPropertyOptional({ type: ClassificationRunResponse, nullable: true })
  lastGenerate!: ClassificationRunResponse | null;

  @ApiPropertyOptional({ type: ClassificationRunResponse, nullable: true })
  lastCalculate!: ClassificationRunResponse | null;

  @ApiPropertyOptional({ type: ClassificationRunResponse, nullable: true, description: 'Any currently in-progress run.' })
  activeRun!: ClassificationRunResponse | null;
}
