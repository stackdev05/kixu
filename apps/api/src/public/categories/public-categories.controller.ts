import { Controller, Get, Param } from "@nestjs/common";
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";

import {
  CategoryDetailResponse,
  CategoryNotFoundResponse,
  CategoryResponse,
} from "./dto/category.response";
import { PublicCategoriesService } from "./public-categories.service";

@ApiTags("public-categories")
@Controller("categories")
export class PublicCategoriesController {
  constructor(private readonly categories: PublicCategoriesService) {}

  @Get()
  @ApiOperation({ summary: "List all categories with published-game counts." })
  @ApiOkResponse({ type: [CategoryResponse] })
  list(): Promise<CategoryResponse[]> {
    return this.categories.list();
  }

  @Get(":slug")
  @ApiOperation({ summary: "Get a single category by slug, including related categories." })
  @ApiOkResponse({ type: CategoryDetailResponse })
  @ApiNotFoundResponse({ type: CategoryNotFoundResponse })
  findOne(@Param("slug") slug: string): Promise<CategoryDetailResponse> {
    return this.categories.findBySlug(slug);
  }
}
