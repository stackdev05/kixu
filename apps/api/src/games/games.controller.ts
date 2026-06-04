import {
  BadRequestException,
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
  Req,
  UseGuards,
  ValidationPipe,
} from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import type { Request } from "express";

import { AdminGuard } from "../auth/admin.guard";
import { JwtAuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import type { JwtUser } from "../auth/jwt-user.type";

import { GamesService } from "./games.service";
import {
  GameDetail,
  GameNotFoundResponse,
  ListGamesResponse,
} from "./dto/game.response";
import { ListGamesQueryDto } from "./dto/list-games.query";
import { CreateGameDto } from "./dto/create-game.dto";
import { UpdateGameDto } from "./dto/update-game.dto";
import { UpdateGameStatusDto } from "./dto/update-game-status.dto";
import { BulkStatusDto, BulkStatusResponseDto } from "./dto/bulk-status.dto";
import {
  BulkApplyCategoriesDto,
  BulkApplyTagsDto,
  BulkApplyResponseDto,
  BulkDeleteGamesDto,
  BulkDeleteGamesResponseDto,
  CompanyOptionDto,
} from "./dto/bulk-taxonomy.dto";

@ApiTags("admin/games")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, AdminGuard)
@Controller("admin/games")
export class GamesController {
  constructor(private readonly games: GamesService) {}

  @Get()
  @ApiOperation({ summary: "List games with filters, sort, and pagination." })
  @ApiOkResponse({ type: ListGamesResponse })
  list(@Query() query: ListGamesQueryDto): Promise<ListGamesResponse> {
    return this.games.list(query);
  }

  @Get("companies")
  @ApiOperation({ summary: "List companies for use in filter dropdowns." })
  @ApiOkResponse({ type: [CompanyOptionDto] })
  listCompanyOptions(): Promise<CompanyOptionDto[]> {
    return this.games.listCompanyOptions();
  }

  @Post()
  @ApiOperation({
    summary: "Create a manual game. status is forced to draft and provider to manual.",
  })
  @ApiCreatedResponse({ type: GameDetail })
  @ApiConflictResponse({ description: "Slug already in use." })
  @ApiBadRequestResponse({ description: "Invalid slug or missing required fields." })
  create(@Body() dto: CreateGameDto): Promise<GameDetail> {
    return this.games.create(dto);
  }

  @Post("bulk-status")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Bulk-update status of up to 500 games." })
  @ApiOkResponse({ type: BulkStatusResponseDto })
  @ApiBadRequestResponse({ description: ">500 IDs or validation error." })
  async bulkSetStatus(
    @Body() dto: BulkStatusDto,
    @CurrentUser() user: JwtUser,
  ): Promise<BulkStatusResponseDto> {
    if (dto.gameIds.length > 500) {
      throw new BadRequestException({ code: 'BULK_LIMIT_EXCEEDED', max: 500 });
    }
    return this.games.bulkSetStatus(dto.gameIds, dto.status, user.id);
  }

  @Post("bulk-apply-tags")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Apply tags to multiple games (additive — existing links preserved)." })
  @ApiOkResponse({ type: BulkApplyResponseDto })
  @ApiBadRequestResponse({ description: "Validation error or invalid UUIDs." })
  bulkApplyTags(@Body() dto: BulkApplyTagsDto): Promise<BulkApplyResponseDto> {
    if (dto.gameIds.length > 500) {
      throw new BadRequestException({ code: 'BULK_LIMIT_EXCEEDED', max: 500 });
    }
    return this.games.bulkApplyTags(dto);
  }

  @Post("bulk-apply-categories")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Set a category on multiple games (replaces existing category assignment)." })
  @ApiOkResponse({ type: BulkApplyResponseDto })
  @ApiBadRequestResponse({ description: "Validation error or invalid UUIDs." })
  bulkApplyCategories(@Body() dto: BulkApplyCategoriesDto): Promise<BulkApplyResponseDto> {
    if (dto.gameIds.length > 500) {
      throw new BadRequestException({ code: 'BULK_LIMIT_EXCEEDED', max: 500 });
    }
    return this.games.bulkApplyCategories(dto);
  }

  @Post("bulk-delete")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Permanently delete multiple games." })
  @ApiOkResponse({ type: BulkDeleteGamesResponseDto })
  @ApiBadRequestResponse({ description: "Validation error or invalid UUIDs." })
  bulkDeleteGames(@Body() dto: BulkDeleteGamesDto): Promise<BulkDeleteGamesResponseDto> {
    if (dto.gameIds.length > 500) {
      throw new BadRequestException({ code: 'BULK_LIMIT_EXCEEDED', max: 500 });
    }
    return this.games.bulkDeleteGames(dto.gameIds);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Permanently delete a single game." })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ type: GameNotFoundResponse })
  async deleteGame(@Param("id", new ParseUUIDPipe()) id: string): Promise<void> {
    return this.games.deleteGame(id);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get a single game including reviewer details." })
  @ApiOkResponse({ type: GameDetail })
  @ApiNotFoundResponse({ type: GameNotFoundResponse })
  findOne(@Param("id", new ParseUUIDPipe()) id: string): Promise<GameDetail> {
    return this.games.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({
    summary: "Update editable fields. status and provider fields are not allowed here.",
  })
  @ApiOkResponse({ type: GameDetail })
  @ApiNotFoundResponse({ type: GameNotFoundResponse })
  @ApiBadRequestResponse({
    description: "Forbidden field present (status or provider tracking fields).",
  })
  @ApiConflictResponse({ description: "Slug collides with another game." })
  update(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body(new ValidationPipe({ whitelist: true, transform: true })) dto: UpdateGameDto,
    @Req() req: Request,
  ): Promise<GameDetail> {
    const rawBody = (req.body ?? {}) as Record<string, unknown>;
    return this.games.update(id, dto, rawBody);
  }

  @Post(":id/status")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Transition a game's review status." })
  @ApiOkResponse({ type: GameDetail })
  @ApiNotFoundResponse({ type: GameNotFoundResponse })
  @ApiBadRequestResponse({ description: "Invalid or no-op transition." })
  updateStatus(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateGameStatusDto,
    @CurrentUser() user: JwtUser,
  ): Promise<GameDetail> {
    return this.games.updateStatus(id, dto, user.id);
  }
}
