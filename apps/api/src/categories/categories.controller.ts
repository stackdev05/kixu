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
  BulkDeleteDto,
  BulkDeleteResponseDto,
  CategoryDeleteResponse,
  MergeCategoriesDto,
  MergeResponseDto,
} from "./dto/bulk-category.dto";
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

import { CategoriesService } from "./categories.service";
import {
  CategoryConflictResponse,
  CategoryNotFoundResponse,
  CategoryResponse,
  ListCategoriesResponse,
} from "./dto/category.response";
import { CreateCategoryDto } from "./dto/create-category.dto";
import { UpdateCategoryDto } from "./dto/update-category.dto";
import { ListCategoriesQueryDto } from "./dto/list-categories.query";

@ApiTags("admin/categories")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, AdminGuard)
@Controller("admin/categories")
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  @ApiOperation({ summary: "List categories with games count, optionally filtered by search." })
  @ApiOkResponse({ type: ListCategoriesResponse })
  list(@Query() query: ListCategoriesQueryDto): Promise<ListCategoriesResponse> {
    return this.categories.list(query);
  }

  @Post()
  @ApiOperation({ summary: "Create a new category." })
  @ApiCreatedResponse({ type: CategoryResponse })
  @ApiConflictResponse({ type: CategoryConflictResponse })
  create(@Body() dto: CreateCategoryDto): Promise<CategoryResponse> {
    return this.categories.create(dto);
  }

  @Post("bulk-delete")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Bulk delete categories. Game links are removed automatically." })
  @ApiOkResponse({ type: BulkDeleteResponseDto })
  @ApiBadRequestResponse({ description: "Validation error or invalid UUIDs." })
  bulkDelete(@Body() dto: BulkDeleteDto): Promise<BulkDeleteResponseDto> {
    return this.categories.bulkDelete(dto.ids);
  }

  @Post("merge")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Merge categories into a target." })
  @ApiOkResponse({ type: MergeResponseDto })
  @ApiNotFoundResponse({ description: "Target category not found (mode=existing)." })
  @ApiConflictResponse({ description: "SLUG_COLLISION — target slug already exists elsewhere." })
  merge(@Body() dto: MergeCategoriesDto): Promise<MergeResponseDto> {
    return this.categories.merge(dto);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update an existing category." })
  @ApiOkResponse({ type: CategoryResponse })
  @ApiNotFoundResponse({ type: CategoryNotFoundResponse })
  @ApiConflictResponse({ type: CategoryConflictResponse })
  update(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateCategoryDto,
  ): Promise<CategoryResponse> {
    return this.categories.update(id, dto);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Delete a category. Cascades through games_categories." })
  @ApiOkResponse({ type: CategoryDeleteResponse })
  @ApiNotFoundResponse({ type: CategoryNotFoundResponse })
  remove(@Param("id", new ParseUUIDPipe()) id: string): Promise<CategoryDeleteResponse> {
    return this.categories.remove(id);
  }
}
