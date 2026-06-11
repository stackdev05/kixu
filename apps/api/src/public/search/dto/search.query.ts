import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsInt, IsNotEmpty, IsOptional, IsString, Max, Min } from "class-validator";

export class SearchQueryDto {
  @ApiProperty({ description: "Search string (case-insensitive partial match on title)." })
  @IsString()
  @IsNotEmpty()
  q!: string;

  @ApiPropertyOptional({ description: "Restrict results to this primary category slug." })
  @IsOptional()
  @IsString()
  categorySlug?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 48, default: 12 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(48)
  limit: number = 12;
}
