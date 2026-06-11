import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsEnum, IsOptional, IsUUID, ValidateIf } from "class-validator";

export class UpdateGameLayoutItemDto {
  @ApiPropertyOptional({ enum: ["sm", "md", "lg"] })
  @IsOptional()
  @IsEnum(["sm", "md", "lg"])
  size?: "sm" | "md" | "lg";

  @ApiPropertyOptional({ enum: ["pinned", "automatic"] })
  @IsOptional()
  @IsEnum(["pinned", "automatic"])
  contentMode?: "pinned" | "automatic";

  @ApiPropertyOptional({ enum: ["popular", "newest"] })
  @IsOptional()
  @IsEnum(["popular", "newest"])
  fillStrategy?: "popular" | "newest";

  @ApiPropertyOptional({ type: String, nullable: true, format: "uuid" })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsUUID()
  gameId?: string | null;
}
