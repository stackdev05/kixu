import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsUUID } from 'class-validator';

export class BulkDeleteDto {
  @ApiProperty({ type: [String] })
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(100)
  @IsUUID('all', { each: true })
  ids!: string[];
}

export class BulkDeleteResponseDto {
  @ApiProperty({ example: 3 }) deleted!: number;
  @ApiProperty({ example: 0 }) notFound!: number;
  @ApiProperty({ example: 12, description: 'Games that had their taxonomy link removed.' }) gamesAffected!: number;
}

export class CategoryDeleteResponse {
  @ApiProperty({ example: 3 }) gamesAffected!: number;
}
