import { Controller, Get } from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { User } from "@kixu/shared";

import { HealthResponse } from "./dto/health.response";

@ApiTags("health")
@Controller("health")
export class HealthController {
  @Get()
  @ApiOperation({ summary: "Liveness probe — returns process uptime and a shared-types sanity flag." })
  @ApiOkResponse({ type: HealthResponse })
  check(): HealthResponse {
    const _user: User = {};
    return {
      status: "ok",
      uptime: process.uptime(),
      sharedTypesOk: _user !== undefined,
    };
  }
}
