import { ApiProperty } from "@nestjs/swagger";
import { IsEnum } from "class-validator";

export const GAME_STATUSES = ["draft", "published", "rejected"] as const;

export class UpdateGameStatusDto {
  @ApiProperty({ enum: GAME_STATUSES })
  @IsEnum(GAME_STATUSES)
  status!: (typeof GAME_STATUSES)[number];
}
