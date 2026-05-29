import { Controller, Get, Param, ParseUUIDPipe, Query, UseGuards } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";

import { AdminGuard } from "../auth/admin.guard";
import { JwtAuthGuard } from "../auth/auth.guard";

import { GamesService } from "./games.service";
import {
  GameDetail,
  GameNotFoundResponse,
  ListGamesResponse,
} from "./dto/game.response";
import { ListGamesQueryDto } from "./dto/list-games.query";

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

  @Get(":id")
  @ApiOperation({ summary: "Get a single game including all provider/embed fields." })
  @ApiOkResponse({ type: GameDetail })
  @ApiNotFoundResponse({ type: GameNotFoundResponse })
  findOne(@Param("id", new ParseUUIDPipe()) id: string): Promise<GameDetail> {
    return this.games.findOne(id);
  }
}
