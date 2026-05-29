import {
  Body,
  Controller,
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

  @Post()
  @ApiOperation({
    summary: "Create a manual game. status is forced to draft and provider to manual.",
  })
  @ApiCreatedResponse({ type: GameDetail })
  create(@Body() dto: CreateGameDto): Promise<GameDetail> {
    return this.games.create(dto);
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
