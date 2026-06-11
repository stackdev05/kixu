import { ApiProperty } from "@nestjs/swagger";

import { GameSummaryResponse } from "./game-summary.response";

export class GameDetailResponse extends GameSummaryResponse {
  @ApiProperty({ type: String, nullable: true })
  instructions!: string | null;

  @ApiProperty({ example: "https://example.com/embed/bubble-shooter" })
  embedUrl!: string;

  @ApiProperty({ type: Number, nullable: true, example: 800 })
  width!: number | null;

  @ApiProperty({ type: Number, nullable: true, example: 600 })
  height!: number | null;

  @ApiProperty({
    enum: ["gamepix", "gamedistribution", "gamemonetize", "manual"],
    example: "gamedistribution",
    description: "Source provider, for provider-specific embed handling.",
  })
  provider!: string;
}

export class GameNotFoundResponse {
  @ApiProperty({ example: 404 })
  statusCode!: number;

  @ApiProperty({ example: "Game not found" })
  message!: string;

  @ApiProperty({ example: "Not Found" })
  error!: string;
}
