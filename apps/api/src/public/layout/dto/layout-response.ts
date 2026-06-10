import { ApiProperty } from "@nestjs/swagger";

import { CategoryResponse } from "../../categories/dto/category.response";
import { GameSummaryResponse } from "../../games/dto/game-summary.response";

export class GameLayoutItemResponse {
  @ApiProperty({ format: "uuid" })
  id!: string;

  @ApiProperty({ example: 0 })
  position!: number;

  @ApiProperty({ enum: ["sm", "md", "lg"] })
  size!: "sm" | "md" | "lg";

  @ApiProperty({ type: GameSummaryResponse, nullable: true })
  game!: GameSummaryResponse | null;
}

export class CategoryLayoutItemResponse {
  @ApiProperty({ format: "uuid" })
  id!: string;

  @ApiProperty({ example: 0 })
  position!: number;

  @ApiProperty({ enum: ["sm", "md"] })
  size!: "sm" | "md";

  @ApiProperty({ type: CategoryResponse, nullable: true })
  category!: CategoryResponse | null;
}

export class LandingLayoutResponse {
  @ApiProperty({ type: [GameLayoutItemResponse] })
  games!: GameLayoutItemResponse[];

  @ApiProperty({ type: [CategoryLayoutItemResponse] })
  categories!: CategoryLayoutItemResponse[];
}
