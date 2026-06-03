import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsEnum, IsUUID } from 'class-validator';

export class BulkStatusDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(500)
  @IsUUID('all', { each: true })
  gameIds!: string[];

  @ApiProperty({ enum: ['draft', 'published', 'rejected'] })
  @IsEnum(['draft', 'published', 'rejected'])
  status!: 'draft' | 'published' | 'rejected';
}

export class BulkStatusResponseDto {
  @ApiProperty({ example: 30 })
  updated!: number;

  @ApiProperty({ example: 10 })
  unchanged!: number;

  @ApiProperty({ example: 0 })
  notFound!: number;
}
