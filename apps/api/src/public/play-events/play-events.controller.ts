import { Body, Controller, HttpCode, HttpStatus, Post, Req, UseGuards } from "@nestjs/common";
import {
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiSecurity,
  ApiTags,
  ApiTooManyRequestsResponse,
} from "@nestjs/swagger";
import { ThrottlerGuard } from "@nestjs/throttler";
import type { Request } from "express";

import { GameNotFoundResponse } from "../games/dto/game-detail.response";
import { OptionalJwtGuard } from "../auth/optional-jwt.guard";
import { CreatePlayEventDto, PlayEventResponse } from "./dto/create-play-event.dto";
import { PlayEventsService } from "./play-events.service";

@ApiTags("public-play-events")
@ApiSecurity("optional-bearer")
@Controller("play-events")
@UseGuards(OptionalJwtGuard, ThrottlerGuard)
export class PlayEventsController {
  constructor(private readonly playEvents: PlayEventsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Record a play for a published game. Links to the user if a valid bearer token is sent.",
  })
  @ApiCreatedResponse({ type: PlayEventResponse })
  @ApiNotFoundResponse({ type: GameNotFoundResponse })
  @ApiTooManyRequestsResponse({ description: "Rate limit exceeded (60 requests/minute per IP)." })
  async create(
    @Body() dto: CreatePlayEventDto,
    @Req() request: Request,
  ): Promise<PlayEventResponse> {
    await this.playEvents.record(dto.gameSlug, request.user?.id ?? null);
    return { success: true };
  }
}
