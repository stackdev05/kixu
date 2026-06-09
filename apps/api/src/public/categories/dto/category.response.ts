import { ApiProperty } from "@nestjs/swagger";

export class CategoryResponse {
  @ApiProperty({ format: "uuid", example: "00000000-0000-0000-0000-000000000000" })
  id!: string;

  @ApiProperty({ example: "puzzle" })
  slug!: string;

  @ApiProperty({ example: "Puzzle" })
  name!: string;

  @ApiProperty({ type: String, nullable: true })
  thumbnail!: string | null;

  @ApiProperty({ example: 42, description: "Published games whose primary category is this one." })
  gamesCount!: number;
}

export class CategoryDetailResponse extends CategoryResponse {
  @ApiProperty({
    type: [CategoryResponse],
    description: "Categories that co-occur with this one, ranked by shared games.",
  })
  relatedCategories!: CategoryResponse[];
}

export class CategoryNotFoundResponse {
  @ApiProperty({ example: 404 })
  statusCode!: number;

  @ApiProperty({ example: "Category not found" })
  message!: string;

  @ApiProperty({ example: "Not Found" })
  error!: string;
}
