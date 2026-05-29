import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from "@nestjs/swagger";

import { AdminGuard } from "../auth/admin.guard";
import { JwtAuthGuard } from "../auth/auth.guard";

import { TagsService } from "./tags.service";
import {
  TagConflictResponse,
  TagDeleteResponse,
  TagNotFoundResponse,
  TagResponse,
} from "./dto/tag.response";
import { CreateTagDto } from "./dto/create-tag.dto";
import { UpdateTagDto } from "./dto/update-tag.dto";

@ApiTags("admin/tags")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, AdminGuard)
@Controller("admin/tags")
export class TagsController {
  constructor(private readonly tags: TagsService) {}

  @Get()
  @ApiOperation({ summary: "List tags with games count, optionally filtered by search." })
  @ApiQuery({ name: "search", required: false, description: "Match name or slug (case-insensitive)." })
  @ApiOkResponse({ type: TagResponse, isArray: true })
  list(@Query("search") search?: string): Promise<TagResponse[]> {
    return this.tags.list(search);
  }

  @Post()
  @ApiOperation({ summary: "Create a new tag." })
  @ApiCreatedResponse({ type: TagResponse })
  @ApiConflictResponse({ type: TagConflictResponse })
  create(@Body() dto: CreateTagDto): Promise<TagResponse> {
    return this.tags.create(dto);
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
  @ApiOperation({
    summary: "Delete a tag. games_tags rows cascade-delete; returns affected count.",
  })
  @ApiOkResponse({ type: TagDeleteResponse })
  @ApiNotFoundResponse({ type: TagNotFoundResponse })
  remove(@Param("id", new ParseUUIDPipe()) id: string): Promise<TagDeleteResponse> {
    return this.tags.remove(id);
  }
}
