import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsEnum, IsOptional,
  IsString, IsUUID, Matches, MaxLength, MinLength, ValidateIf, ValidateNested,
} from 'class-validator';

export class BulkDeleteDto {
  @ApiProperty({ type: [String] })
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(100)
  @IsUUID('all', { each: true })
  ids!: string[];
}

export class MergeTargetDto {
  @ApiProperty({ enum: ['existing', 'new'] })
  @IsEnum(['existing', 'new'])
  mode!: 'existing' | 'new';

  @ApiPropertyOptional()
  @ValidateIf(o => o.mode === 'existing')
  @IsUUID() @IsOptional()
  id?: string;

  @ApiPropertyOptional()
  @ValidateIf(o => o.mode === 'new')
  @IsString() @MinLength(1) @MaxLength(100) @IsOptional()
  name?: string;

  @ApiPropertyOptional()
  @ValidateIf(o => o.mode === 'new')
  @IsString() @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/) @MaxLength(60) @IsOptional()
  slug?: string;
}

export class MergeCategoriesDto {
  @ApiProperty({ type: [String] })
  @IsArray() @ArrayMinSize(2) @ArrayMaxSize(100)
  @IsUUID('all', { each: true })
  sourceIds!: string[];

  @ApiProperty({ type: MergeTargetDto })
  @ValidateNested() @Type(() => MergeTargetDto)
  target!: MergeTargetDto;
}

export class MergeTagsDto {
  @ApiProperty({ type: [String] })
  @IsArray() @ArrayMinSize(2) @ArrayMaxSize(100)
  @IsUUID('all', { each: true })
  sourceIds!: string[];

  @ApiProperty({ type: MergeTargetDto })
  @ValidateNested() @Type(() => MergeTargetDto)
  target!: MergeTargetDto;
}

export class BulkDeleteResponseDto {
  @ApiProperty({ example: 3 }) deleted!: number;
  @ApiProperty({ example: 0 }) notFound!: number;
  @ApiProperty({ example: 12, description: 'Games that had their taxonomy link removed.' }) gamesAffected!: number;
}

export class MergeResponseDto {
  @ApiProperty() gamesAffected!: number;
  @ApiProperty({ type: [String] }) deletedIds!: string[];
  @ApiProperty({ type: Object }) target!: { id: string; name: string; slug: string };
}

export class CategoryDeleteResponse {
  @ApiProperty({ example: 3 }) gamesAffected!: number;
}
