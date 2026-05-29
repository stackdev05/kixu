import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class GameTaxonomyRef {
  @ApiProperty({ format: "uuid" })
  id!: string;

  @ApiProperty({ example: "puzzle" })
  slug!: string;

  @ApiProperty({ example: "Puzzle" })
  name!: string;
}

export class ReviewerRef {
  @ApiProperty({ format: "uuid" })
  id!: string;

  @ApiProperty({ example: "admin@example.com" })
  email!: string;
}

export class GameListItem {
  @ApiProperty({ format: "uuid" })
  id!: string;

  @ApiProperty({ example: "block-puzzle" })
  slug!: string;

  @ApiProperty({ example: "Block Puzzle" })
  title!: string;

  @ApiProperty({ enum: ["draft", "published", "rejected"] })
  status!: string;

  @ApiProperty({ example: "gamepix" })
  provider!: string;

  @ApiProperty({ type: String, nullable: true })
  thumbnailUrl!: string | null;

  @ApiProperty({ example: 0 })
  playCount!: number;

  @ApiProperty({ type: Number, nullable: true })
  qualityScore!: number | null;

  @ApiProperty({ example: "2026-01-15T12:00:00.000Z" })
  updatedAt!: string;

  @ApiProperty({ example: "2026-01-15T12:00:00.000Z" })
  createdAt!: string;

  @ApiProperty({ type: GameTaxonomyRef, isArray: true })
  categories!: GameTaxonomyRef[];

  @ApiProperty({ type: GameTaxonomyRef, isArray: true })
  tags!: GameTaxonomyRef[];
}

export class ListGamesResponse {
  @ApiProperty({ type: GameListItem, isArray: true })
  data!: GameListItem[];

  @ApiProperty({ example: 42 })
  total!: number;

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 25 })
  limit!: number;
}

export class GameDetail extends GameListItem {
  @ApiProperty({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty({ type: String, nullable: true })
  bannerUrl!: string | null;

  @ApiProperty({ type: String, nullable: true })
  iconUrl!: string | null;

  @ApiProperty({ example: "iframe" })
  embedType!: string;

  @ApiProperty({ example: "https://example.com/games/foo" })
  embedUrl!: string;

  @ApiProperty({ type: Number, nullable: true })
  width!: number | null;

  @ApiProperty({ type: Number, nullable: true })
  height!: number | null;

  @ApiProperty({ type: String, nullable: true })
  orientation!: string | null;

  @ApiProperty()
  desktopCompatible!: boolean;

  @ApiProperty()
  mobileCompatible!: boolean;

  @ApiProperty({ type: String, nullable: true })
  sourceUrl!: string | null;

  @ApiProperty({ type: String, nullable: true })
  providerGameId!: string | null;

  @ApiProperty({ type: String, nullable: true })
  providerNamespace!: string | null;

  @ApiProperty({ type: String, nullable: true })
  providerPublishedAt!: string | null;

  @ApiProperty({ type: String, nullable: true })
  providerUpdatedAt!: string | null;

  @ApiPropertyOptional({ type: Object, nullable: true })
  providerPayload!: unknown;

  @ApiProperty({ type: String, nullable: true })
  reviewedAt!: string | null;

  @ApiProperty({ type: ReviewerRef, nullable: true })
  reviewedBy!: ReviewerRef | null;
}

export class GameNotFoundResponse {
  @ApiProperty({ example: 404 })
  statusCode!: number;

  @ApiProperty({ example: "Game not found" })
  message!: string;

  @ApiProperty({ example: "Not Found" })
  error!: string;
}
