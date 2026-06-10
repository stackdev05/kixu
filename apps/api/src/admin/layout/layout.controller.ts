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
  Put,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";

import { AdminGuard } from "../auth/admin.guard";
import { JwtAuthGuard } from "../auth/auth.guard";

import { AdminLayoutService } from "./admin-layout.service";
import { ReorderLayoutItemsDto } from "./dto/reorder-layout-items.dto";
import { UpdateCategoryLayoutItemDto } from "./dto/update-category-layout-item.dto";
import { UpdateGameLayoutItemDto } from "./dto/update-game-layout-item.dto";
import {
  CategoryLayoutItemAdminResponse,
  GameLayoutItemAdminResponse,
} from "./dto/layout-item-admin.response";

@ApiTags("admin/layout")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, AdminGuard)
@Controller("admin/layout/landing")
export class AdminLayoutController {
  constructor(private readonly layout: AdminLayoutService) {}

  @Get("games")
  @ApiOperation({ summary: "List landing game layout tiles ordered by position." })
  @ApiOkResponse({ type: GameLayoutItemAdminResponse, isArray: true })
  listGames(): Promise<GameLayoutItemAdminResponse[]> {
    return this.layout.listGames();
  }

  @Post("games")
  @ApiOperation({ summary: "Append a game tile with default settings." })
  @ApiOkResponse({ type: GameLayoutItemAdminResponse })
  addGame(): Promise<GameLayoutItemAdminResponse> {
    return this.layout.addGame();
  }

  @Put("games/order")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Reorder game tiles by the given id sequence." })
  @ApiNoContentResponse()
  reorderGames(@Body() dto: ReorderLayoutItemsDto): Promise<void> {
    return this.layout.reorderGames(dto.orderedIds);
  }

  @Patch("games/:id")
  @ApiOperation({ summary: "Update a game tile." })
  @ApiOkResponse({ type: GameLayoutItemAdminResponse })
  updateGame(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: UpdateGameLayoutItemDto,
  ): Promise<GameLayoutItemAdminResponse> {
    return this.layout.updateGame(id, dto);
  }

  @Delete("games/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete a game tile." })
  @ApiNoContentResponse()
  deleteGame(@Param("id", ParseUUIDPipe) id: string): Promise<void> {
    return this.layout.deleteGame(id);
  }

  @Get("categories")
  @ApiOperation({ summary: "List landing category layout tiles ordered by position." })
  @ApiOkResponse({ type: CategoryLayoutItemAdminResponse, isArray: true })
  listCategories(): Promise<CategoryLayoutItemAdminResponse[]> {
    return this.layout.listCategories();
  }

  @Post("categories")
  @ApiOperation({ summary: "Append a category tile with default settings." })
  @ApiOkResponse({ type: CategoryLayoutItemAdminResponse })
  addCategory(): Promise<CategoryLayoutItemAdminResponse> {
    return this.layout.addCategory();
  }

  @Put("categories/order")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Reorder category tiles by the given id sequence." })
  @ApiNoContentResponse()
  reorderCategories(@Body() dto: ReorderLayoutItemsDto): Promise<void> {
    return this.layout.reorderCategories(dto.orderedIds);
  }

  @Patch("categories/:id")
  @ApiOperation({ summary: "Update a category tile." })
  @ApiOkResponse({ type: CategoryLayoutItemAdminResponse })
  updateCategory(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: UpdateCategoryLayoutItemDto,
  ): Promise<CategoryLayoutItemAdminResponse> {
    return this.layout.updateCategory(id, dto);
  }

  @Delete("categories/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete a category tile." })
  @ApiNoContentResponse()
  deleteCategory(@Param("id", ParseUUIDPipe) id: string): Promise<void> {
    return this.layout.deleteCategory(id);
  }
}
