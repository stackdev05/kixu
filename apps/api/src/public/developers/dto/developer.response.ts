import { ApiProperty } from "@nestjs/swagger";

export class DeveloperResponse {
  @ApiProperty({ format: "uuid", example: "00000000-0000-0000-0000-000000000000" })
  id!: string;

  @ApiProperty({ example: "acme-studios" })
  slug!: string;

  @ApiProperty({ example: "Acme Studios" })
  name!: string;

  @ApiProperty({ example: 42, description: "Published games by this developer." })
  gamesCount!: number;
}

export class DeveloperNotFoundResponse {
  @ApiProperty({ example: 404 })
  statusCode!: number;

  @ApiProperty({ example: "Developer not found" })
  message!: string;

  @ApiProperty({ example: "Not Found" })
  error!: string;
}
