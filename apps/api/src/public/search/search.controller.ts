import { Controller, Get, Query } from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";

import { GameSummaryResponse } from "../games/dto/game-summary.response";
import { SearchQueryDto } from "./dto/search.query";
import { SearchService } from "./search.service";

@ApiTags("public-search")
@Controller("search")
export class SearchController {
  constructor(private readonly search: SearchService) {}

  @Get()
  @ApiOperation({ summary: "Search published games by title, ordered by popularity." })
  @ApiOkResponse({ type: [GameSummaryResponse] })
  query(@Query() query: SearchQueryDto): Promise<GameSummaryResponse[]> {
    return this.search.search(query);
  }
}
