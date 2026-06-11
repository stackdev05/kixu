import { ApiProperty } from "@nestjs/swagger";

export class CategoryRefResponse {
  @ApiProperty({ format: "uuid", example: "00000000-0000-0000-0000-000000000000" })
  id!: string;

  @ApiProperty({ example: "puzzle" })
  slug!: string;

  @ApiProperty({ example: "Puzzle" })
  name!: string;

  @ApiProperty({ type: String, nullable: true })
  thumbnail!: string | null;
}

export class DeveloperRefResponse {
  @ApiProperty({ format: "uuid", example: "00000000-0000-0000-0000-000000000000" })
  id!: string;

  @ApiProperty({ example: "acme-studios" })
  slug!: string;

  @ApiProperty({ example: "Acme Studios" })
  name!: string;
}
