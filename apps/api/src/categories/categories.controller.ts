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
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from "@nestjs/swagger";

import { AdminGuard } from "../auth/admin.guard";
import { JwtAuthGuard } from "../auth/auth.guard";

import { CategoriesService } from "./categories.service";
import {
  CategoryConflictResponse,
  CategoryInUseResponse,
  CategoryNotFoundResponse,
  CategoryResponse,
} from "./dto/category.response";
import { CreateCategoryDto } from "./dto/create-category.dto";
import { UpdateCategoryDto } from "./dto/update-category.dto";

@ApiTags("admin/categories")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, AdminGuard)
@Controller("admin/categories")
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  @ApiOperation({ summary: "List categories with games count, optionally filtered by search." })
  @ApiQuery({ name: "search", required: false, description: "Match name or slug (case-insensitive)." })
  @ApiOkResponse({ type: CategoryResponse, isArray: true })
  list(@Query("search") search?: string): Promise<CategoryResponse[]> {
    return this.categories.list(search);
  }

  @Post()
  @ApiOperation({ summary: "Create a new category." })
  @ApiCreatedResponse({ type: CategoryResponse })
  @ApiConflictResponse({ type: CategoryConflictResponse })
  create(@Body() dto: CreateCategoryDto): Promise<CategoryResponse> {
    return this.categories.create(dto);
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
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete a category if it has no games." })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ type: CategoryNotFoundResponse })
  @ApiConflictResponse({ type: CategoryInUseResponse })
  remove(@Param("id", new ParseUUIDPipe()) id: string): Promise<void> {
    return this.categories.remove(id);
  }
}
