import { Controller, Get, Param, Query } from "@nestjs/common";
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";

import { GameDetailResponse, GameNotFoundResponse } from "./dto/game-detail.response";
import { PaginatedGamesResponse } from "./dto/game-summary.response";
import { ListGamesQueryDto } from "./dto/list-games.query";
import { PublicGamesService } from "./public-games.service";

@ApiTags("public-games")
@Controller("games")
export class PublicGamesController {
  constructor(private readonly games: PublicGamesService) {}

  @Get()
  @ApiOperation({ summary: "List published games with optional category/search filters, sort, and pagination." })
  @ApiOkResponse({ type: PaginatedGamesResponse })
  list(@Query() query: ListGamesQueryDto): Promise<PaginatedGamesResponse> {
    return this.games.list(query);
  }

  @Get(":slug")
  @ApiOperation({ summary: "Get a single published game by slug." })
  @ApiOkResponse({ type: GameDetailResponse })
  @ApiNotFoundResponse({ type: GameNotFoundResponse })
  findOne(@Param("slug") slug: string): Promise<GameDetailResponse> {
    return this.games.findBySlug(slug);
  }
}
