import { ApiProperty } from "@nestjs/swagger";
import { ArrayMaxSize, ArrayMinSize, IsArray, IsUUID } from "class-validator";

export class BulkApplyTagsDto {
  @ApiProperty({ type: [String] })
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(500)
  @IsUUID('all', { each: true })
  gameIds!: string[];

  @ApiProperty({ type: [String] })
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(200)
  @IsUUID('all', { each: true })
  tagIds!: string[];
}

export class BulkApplyCategoriesDto {
  @ApiProperty({ type: [String] })
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(500)
  @IsUUID('all', { each: true })
  gameIds!: string[];

  @ApiProperty({ type: [String] })
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(200)
  @IsUUID('all', { each: true })
  categoryIds!: string[];
}

export class BulkApplyResponseDto {
  @ApiProperty({ example: 42, description: "Number of new game-tag links created, or games updated." })
  applied!: number;
}

export class CompanyOptionDto {
  @ApiProperty({ format: "uuid", example: "00000000-0000-0000-0000-000000000000" })
  id!: string;

  @ApiProperty({ example: "GamePix" })
  name!: string;

  @ApiProperty({ enum: ["gamepix", "gamedistribution", "gamemonetize", "manual"], example: "gamepix" })
  provider!: string;
}

export class BulkDeleteGamesDto {
  @ApiProperty({ type: [String] })
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(500)
  @IsUUID('all', { each: true })
  gameIds!: string[];
}

export class BulkDeleteGamesResponseDto {
  @ApiProperty({ example: 10 }) deleted!: number;
  @ApiProperty({ example: 0 }) notFound!: number;
}
