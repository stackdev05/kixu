import { ApiProperty } from "@nestjs/swagger";

export class LayoutGameRef {
  @ApiProperty({ format: "uuid" })
  id!: string;

  @ApiProperty({ example: "block-puzzle" })
  slug!: string;

  @ApiProperty({ example: "Block Puzzle" })
  title!: string;

  @ApiProperty({ type: String, nullable: true })
  thumbnailUrl!: string | null;

  @ApiProperty({ enum: ["draft", "published", "rejected"] })
  status!: string;
}

export class LayoutCategoryRef {
  @ApiProperty({ format: "uuid" })
  id!: string;

  @ApiProperty({ example: "puzzle" })
  slug!: string;

  @ApiProperty({ example: "Puzzle" })
  name!: string;

  @ApiProperty({ type: String, nullable: true })
  thumbnailUrl!: string | null;
}

export class GameLayoutItemAdminResponse {
  @ApiProperty({ format: "uuid" })
  id!: string;

  @ApiProperty({ example: 0 })
  position!: number;

  @ApiProperty({ enum: ["sm", "md", "lg"] })
  size!: "sm" | "md" | "lg";

  @ApiProperty({ enum: ["pinned", "automatic"] })
  contentMode!: "pinned" | "automatic";

  @ApiProperty({ enum: ["popular", "newest"] })
  fillStrategy!: "popular" | "newest";

  @ApiProperty({ type: LayoutGameRef, nullable: true })
  game!: LayoutGameRef | null;
}

export class CategoryLayoutItemAdminResponse {
  @ApiProperty({ format: "uuid" })
  id!: string;

  @ApiProperty({ example: 0 })
  position!: number;

  @ApiProperty({ enum: ["sm", "md"] })
  size!: "sm" | "md";

  @ApiProperty({ enum: ["pinned", "automatic"] })
  contentMode!: "pinned" | "automatic";

  @ApiProperty({ enum: ["popular", "newest"] })
  fillStrategy!: "popular" | "newest";

  @ApiProperty({ type: LayoutCategoryRef, nullable: true })
  category!: LayoutCategoryRef | null;
}
