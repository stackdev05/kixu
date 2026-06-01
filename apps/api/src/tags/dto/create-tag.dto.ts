import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { IsString, Length, Matches, MaxLength } from "class-validator";

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export class CreateTagDto {
  @ApiProperty({ minLength: 1, maxLength: 60, example: "Multiplayer" })
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @Length(1, 60)
  name!: string;

  @ApiProperty({
    maxLength: 40,
    example: "multiplayer",
    description: "Lowercase kebab-case slug (a-z, 0-9, hyphens).",
  })
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @MaxLength(40)
  @Matches(SLUG_REGEX, { message: "slug must be lowercase kebab-case (a-z, 0-9, hyphens)" })
  slug!: string;
}
