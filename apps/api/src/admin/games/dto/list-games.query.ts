import { ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsEnum, IsInt, IsOptional, IsString, IsUUID, Max, Min } from "class-validator";

export type GameStatus = "draft" | "published" | "rejected";
export type GameProvider = "gamepix" | "gamedistribution" | "gamemonetize" | "manual";
export type GameSortKey = "created_at" | "updated_at" | "play_count";
export type SortOrder = "asc" | "desc";

const GAME_STATUSES: GameStatus[] = ["draft", "published", "rejected"];
const GAME_PROVIDERS: GameProvider[] = ["gamepix", "gamedistribution", "gamemonetize", "manual"];
const SORT_KEYS: GameSortKey[] = ["created_at", "updated_at", "play_count"];
const SORT_ORDERS: SortOrder[] = ["asc", "desc"];

export class ListGamesQueryDto {
  @ApiPropertyOptional({ description: "Match title or slug (case-insensitive)." })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: GAME_STATUSES })
  @IsOptional()
  @IsEnum(GAME_STATUSES)
  status?: GameStatus;

  @ApiPropertyOptional({ enum: GAME_PROVIDERS })
  @IsOptional()
  @IsEnum(GAME_PROVIDERS)
  provider?: GameProvider;

  @ApiPropertyOptional({ format: "uuid" })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional({ format: "uuid" })
  @IsOptional()
  @IsUUID()
  tagId?: string;

  @ApiPropertyOptional({ format: "uuid" })
  @IsOptional()
  @IsUUID()
  developerId?: string;

  @ApiPropertyOptional({ enum: SORT_KEYS, default: "updated_at" })
  @IsOptional()
  @IsEnum(SORT_KEYS)
  sort: GameSortKey = "updated_at";

  @ApiPropertyOptional({ enum: SORT_ORDERS, default: "desc" })
  @IsOptional()
  @IsEnum(SORT_ORDERS)
  order: SortOrder = "desc";

  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 25 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 25;
}
