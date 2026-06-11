import { ApiProperty } from "@nestjs/swagger";

import { CategoryRefResponse, DeveloperRefResponse } from "./refs.response";

export class GameSummaryResponse {
  @ApiProperty({ format: "uuid", example: "00000000-0000-0000-0000-000000000000" })
  id!: string;

  @ApiProperty({ example: "bubble-shooter" })
  slug!: string;

  @ApiProperty({ example: "Bubble Shooter" })
  title!: string;

  @ApiProperty({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty({ type: String, nullable: true })
  thumbnailUrl!: string | null;

  @ApiProperty({ example: 1234 })
  playCount!: number;

  @ApiProperty({ type: [String], example: ["ios", "android"] })
  mobilePlatforms!: string[];

  @ApiProperty({ example: true })
  desktopCompatible!: boolean;

  @ApiProperty({ type: String, nullable: true, example: "landscape" })
  orientation!: string | null;

  @ApiProperty({
    type: CategoryRefResponse,
    nullable: true,
    description: "Primary category, or null if uncategorized.",
  })
  primaryCategory!: CategoryRefResponse | null;

  @ApiProperty({
    type: [CategoryRefResponse],
    description: "Non-primary categories, sorted by name.",
  })
  secondaryCategories!: CategoryRefResponse[];

  @ApiProperty({ type: DeveloperRefResponse, nullable: true })
  developer!: DeveloperRefResponse | null;

  @ApiProperty({ example: "2026-01-15T12:00:00.000Z" })
  createdAt!: string;
}

export class PaginatedGamesResponse {
  @ApiProperty({ type: [GameSummaryResponse] })
  data!: GameSummaryResponse[];

  @ApiProperty({ example: 120 })
  total!: number;

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 24 })
  limit!: number;
}
