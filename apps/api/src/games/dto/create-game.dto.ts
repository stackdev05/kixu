import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import {
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Length,
  Matches,
  MaxLength,
  Min,
} from "class-validator";

function toNullableInt({ value }: { value: unknown }): number | null | undefined {
  if (value === null || value === "" || value === undefined) return value === undefined ? undefined : null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string") {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export const GAME_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const EMBED_TYPES = ["iframe", "redirect"] as const;
export const ORIENTATIONS = ["landscape", "portrait", "both"] as const;

export class CreateGameDto {
  @ApiProperty({ minLength: 1, maxLength: 200, example: "Block Puzzle" })
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @Length(1, 200)
  title!: string;

  @ApiPropertyOptional({
    maxLength: 120,
    description: "Lowercase kebab-case. Auto-generated from title if omitted.",
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  @Matches(GAME_SLUG_REGEX, { message: "slug must be lowercase kebab-case (a-z, 0-9, hyphens)" })
  slug?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ nullable: true })
  @Transform(({ value }) => (value === "" ? null : value))
  @IsOptional()
  @IsUrl({ require_protocol: true })
  thumbnailUrl?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @Transform(({ value }) => (value === "" ? null : value))
  @IsOptional()
  @IsUrl({ require_protocol: true })
  bannerUrl?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @Transform(({ value }) => (value === "" ? null : value))
  @IsOptional()
  @IsUrl({ require_protocol: true })
  iconUrl?: string | null;

  @ApiProperty({ example: "https://example.com/games/foo" })
  @IsUrl({ require_protocol: true })
  embedUrl!: string;

  @ApiPropertyOptional({ enum: EMBED_TYPES, default: "iframe" })
  @IsOptional()
  @IsEnum(EMBED_TYPES)
  embedType?: (typeof EMBED_TYPES)[number];

  @ApiPropertyOptional({ minimum: 1, nullable: true })
  @Transform(toNullableInt)
  @IsOptional()
  @IsInt()
  @Min(1)
  width?: number | null;

  @ApiPropertyOptional({ minimum: 1, nullable: true })
  @Transform(toNullableInt)
  @IsOptional()
  @IsInt()
  @Min(1)
  height?: number | null;

  @ApiPropertyOptional({ enum: ORIENTATIONS })
  @IsOptional()
  @IsEnum(ORIENTATIONS)
  orientation?: (typeof ORIENTATIONS)[number];

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  mobileCompatible?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  desktopCompatible?: boolean;

  @ApiPropertyOptional({ type: [String], format: "uuid" })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsUUID("4", { each: true })
  categoryIds?: string[];

  @ApiPropertyOptional({ type: [String], format: "uuid" })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsUUID("4", { each: true })
  tagIds?: string[];
}
