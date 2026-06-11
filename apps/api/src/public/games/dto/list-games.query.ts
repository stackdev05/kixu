import { ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from "class-validator";

export const GAME_SORTS = ["popular", "newest"] as const;
export type GameSort = (typeof GAME_SORTS)[number];

export class ListGamesQueryDto {
  @ApiPropertyOptional({ description: "Filter to games whose primary category has this slug." })
  @IsOptional()
  @IsString()
  categorySlug?: string;

  @ApiPropertyOptional({ description: "Filter to games by this developer slug." })
  @IsOptional()
  @IsString()
  developerSlug?: string;

  @ApiPropertyOptional({ description: "Case-insensitive partial match on title." })
  @IsOptional()
  @IsString()
  q?: string;

  @ApiPropertyOptional({ enum: GAME_SORTS, default: "popular" })
  @IsOptional()
  @IsEnum(GAME_SORTS)
  sort: GameSort = "popular";

  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 24 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 24;
}
