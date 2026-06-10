import { ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from "class-validator";

export type CategoriesSortKey = "name" | "created_at" | "updated_at" | "games_count";

const SORT_KEYS: CategoriesSortKey[] = ["name", "created_at", "updated_at", "games_count"];

export class ListCategoriesQueryDto {
  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: 2000, default: 25 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(2000)
  limit: number = 25;

  @ApiPropertyOptional({ description: "Match name or slug (case-insensitive)." })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: SORT_KEYS, default: "name" })
  @IsOptional()
  @IsIn(SORT_KEYS)
  sort: CategoriesSortKey = "name";

  @ApiPropertyOptional({ enum: ["asc", "desc"], default: "asc" })
  @IsOptional()
  @IsIn(["asc", "desc"])
  order: "asc" | "desc" = "asc";
}
