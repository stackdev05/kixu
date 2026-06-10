import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsEnum, IsOptional, IsUUID, ValidateIf } from "class-validator";

export class UpdateCategoryLayoutItemDto {
  @ApiPropertyOptional({ enum: ["sm", "md"] })
  @IsOptional()
  @IsEnum(["sm", "md"])
  size?: "sm" | "md";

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
  categoryId?: string | null;
}
