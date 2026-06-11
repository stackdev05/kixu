import { ApiProperty } from "@nestjs/swagger";

export class CategoryResponse {
  @ApiProperty({ format: "uuid", example: "00000000-0000-0000-0000-000000000000" })
  id!: string;

  @ApiProperty({ example: "puzzle" })
  slug!: string;

  @ApiProperty({ example: "Puzzle" })
  name!: string;

  @ApiProperty({ type: String, nullable: true })
  thumbnailUrl!: string | null;

  @ApiProperty({ example: 0 })
  gamesCount!: number;

  @ApiProperty({ example: "2026-01-15T12:00:00.000Z" })
  createdAt!: string;

  @ApiProperty({ example: "2026-01-15T12:00:00.000Z" })
  updatedAt!: string;
}

export class CategoryInUseResponse {
  @ApiProperty({ example: 409 })
  statusCode!: number;

  @ApiProperty({ example: "CATEGORY_IN_USE" })
  code!: "CATEGORY_IN_USE";

  @ApiProperty({
    example: 3,
    description: "Number of games using this category. -1 if indeterminate (concurrent request race).",
  })
  gamesCount!: number;

  @ApiProperty({ example: "Cannot delete category in use" })
  message!: string;
}

export class CategoryConflictResponse {
  @ApiProperty({ example: 409 })
  statusCode!: number;

  @ApiProperty({ example: "Slug already in use" })
  message!: string;

  @ApiProperty({ example: "Conflict" })
  error!: string;
}

export class CategoryNotFoundResponse {
  @ApiProperty({ example: 404 })
  statusCode!: number;

  @ApiProperty({ example: "Category not found" })
  message!: string;

  @ApiProperty({ example: "Not Found" })
  error!: string;
}

export class ListCategoriesResponse {
  @ApiProperty({ type: [CategoryResponse] })
  data!: CategoryResponse[];

  @ApiProperty({ example: 20, description: "Total number of categories matching the query." })
  total!: number;

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 25 })
  limit!: number;
}
