import { ApiProperty } from "@nestjs/swagger";

export class TagResponse {
  @ApiProperty({ format: "uuid", example: "00000000-0000-0000-0000-000000000000" })
  id!: string;

  @ApiProperty({ example: "multiplayer" })
  slug!: string;

  @ApiProperty({ example: "Multiplayer" })
  name!: string;

  @ApiProperty({ example: 0 })
  gamesCount!: number;

  @ApiProperty({ example: "2026-01-15T12:00:00.000Z" })
  createdAt!: string;

  @ApiProperty({ example: "2026-01-15T12:00:00.000Z" })
  updatedAt!: string;
}

export class TagDeleteResponse {
  @ApiProperty({ example: 3, description: "Number of games_tags rows removed by cascade." })
  gamesAffected!: number;
}

export class TagConflictResponse {
  @ApiProperty({ example: 409 })
  statusCode!: number;

  @ApiProperty({ example: "Slug already in use" })
  message!: string;

  @ApiProperty({ example: "Conflict" })
  error!: string;
}

export class TagNotFoundResponse {
  @ApiProperty({ example: 404 })
  statusCode!: number;

  @ApiProperty({ example: "Tag not found" })
  message!: string;

  @ApiProperty({ example: "Not Found" })
  error!: string;
}

export class ListTagsResponse {
  @ApiProperty({ type: [TagResponse] })
  data!: TagResponse[];

  @ApiProperty({ example: 100, description: "Total number of tags matching the query." })
  total!: number;

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 25 })
  limit!: number;
}
