import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";

import { AdminGuard } from "../auth/admin.guard";
import { JwtAuthGuard } from "../auth/auth.guard";

import { TagsService } from "./tags.service";
import {
  ListTagsResponse,
  TagConflictResponse,
  TagDeleteResponse,
  TagNotFoundResponse,
  TagResponse,
} from "./dto/tag.response";
import { CreateTagDto } from "./dto/create-tag.dto";
import { UpdateTagDto } from "./dto/update-tag.dto";
import { ListTagsQueryDto } from "./dto/list-tags.query";
import {
  BulkDeleteDto,
  BulkDeleteResponseDto,
  MergeResponseDto,
  MergeTagsDto,
} from "../categories/dto/bulk-category.dto";

@ApiTags("admin/tags")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, AdminGuard)
@Controller("admin/tags")
export class TagsController {
  constructor(private readonly tags: TagsService) {}

  @Get()
  @ApiOperation({ summary: "List tags with games count, optionally filtered by search." })
  @ApiOkResponse({ type: ListTagsResponse })
  list(@Query() query: ListTagsQueryDto): Promise<ListTagsResponse> {
    return this.tags.list(query);
  }

  @Post()
  @ApiOperation({ summary: "Create a new tag." })
  @ApiCreatedResponse({ type: TagResponse })
  @ApiConflictResponse({ type: TagConflictResponse })
  create(@Body() dto: CreateTagDto): Promise<TagResponse> {
    return this.tags.create(dto);
  }

  @Post("bulk-delete")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Bulk delete tags. Game links are removed automatically." })
  @ApiOkResponse({ type: BulkDeleteResponseDto })
  @ApiBadRequestResponse({ description: "Validation error or invalid UUIDs." })
  bulkDelete(@Body() dto: BulkDeleteDto): Promise<BulkDeleteResponseDto> {
    return this.tags.bulkDelete(dto.ids);
  }

  @Post("merge")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Merge tags into a target." })
  @ApiOkResponse({ type: MergeResponseDto })
  @ApiNotFoundResponse({ description: "Target tag not found (mode=existing)." })
  @ApiConflictResponse({ description: "SLUG_COLLISION — target slug already exists elsewhere." })
  merge(@Body() dto: MergeTagsDto): Promise<MergeResponseDto> {
    return this.tags.merge(dto);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update an existing tag." })
  @ApiOkResponse({ type: TagResponse })
  @ApiNotFoundResponse({ type: TagNotFoundResponse })
  @ApiConflictResponse({ type: TagConflictResponse })
  update(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateTagDto,
  ): Promise<TagResponse> {
    return this.tags.update(id, dto);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Delete a tag. games_tags rows cascade-delete; returns affected count.",
  })
  @ApiOkResponse({ type: TagDeleteResponse })
  @ApiNotFoundResponse({ type: TagNotFoundResponse })
  remove(@Param("id", new ParseUUIDPipe()) id: string): Promise<TagDeleteResponse> {
    return this.tags.remove(id);
  }
}
