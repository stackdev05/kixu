import { Controller, Get, Param } from "@nestjs/common";
import { ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";

import { DeveloperNotFoundResponse, DeveloperResponse } from "./dto/developer.response";
import { PublicDevelopersService } from "./public-developers.service";

@ApiTags("public-developers")
@Controller("developers")
export class PublicDevelopersController {
  constructor(private readonly developers: PublicDevelopersService) {}

  @Get()
  @ApiOperation({ summary: "List developers with published-game counts, ordered by name." })
  @ApiOkResponse({ type: [DeveloperResponse] })
  list(): Promise<DeveloperResponse[]> {
    return this.developers.list();
  }

  @Get(":slug")
  @ApiOperation({ summary: "Get a single developer by slug." })
  @ApiOkResponse({ type: DeveloperResponse })
  @ApiNotFoundResponse({ type: DeveloperNotFoundResponse })
  findOne(@Param("slug") slug: string): Promise<DeveloperResponse> {
    return this.developers.findBySlug(slug);
  }
}
