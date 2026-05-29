import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { IsString, Length, Matches, MaxLength } from "class-validator";

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export class CreateCategoryDto {
  @ApiProperty({ minLength: 1, maxLength: 100, example: "Puzzle" })
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @Length(1, 100)
  name!: string;

  @ApiProperty({
    maxLength: 60,
    example: "puzzle",
    description: "Lowercase kebab-case slug (a-z, 0-9, hyphens).",
  })
  @IsString()
  @MaxLength(60)
  @Matches(SLUG_REGEX, { message: "slug must be lowercase kebab-case (a-z, 0-9, hyphens)" })
  slug!: string;
}
