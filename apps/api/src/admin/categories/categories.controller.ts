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

import { AdminGuard } from "../../auth/admin.guard";
import { JwtAuthGuard } from "../../auth/auth.guard";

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
import { ImportCategoriesDto, ImportCategoriesResponseDto } from "./dto/import-categories.dto";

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

  @Post("import")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Import categories from a [{ slug, name }] array. Existing slugs are skipped." })
  @ApiOkResponse({ type: ImportCategoriesResponseDto })
  @ApiBadRequestResponse({ description: "Body is not a valid array of import entries." })
  importCategories(@Body() dto: ImportCategoriesDto): Promise<ImportCategoriesResponseDto> {
    return this.categories.importCategories(dto.items);
  }

  @Post("bulk-delete")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Bulk delete categories. Game links are removed automatically." })
  @ApiOkResponse({ type: BulkDeleteResponseDto })
  @ApiBadRequestResponse({ description: "Validation error or invalid UUIDs." })
  bulkDelete(@Body() dto: BulkDeleteDto): Promise<BulkDeleteResponseDto> {
    return this.categories.bulkDelete(dto.ids);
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
