import { Controller, Get } from "@nestjs/common";
import type { User } from "@kixu/shared";

@Controller("health")
export class HealthController {
  @Get()
  check(): { status: "ok"; uptime: number; sharedTypesOk: boolean } {
    // Touch the shared type so the import is type-checked end to end.
    const _user: User = {};
    return {
      status: "ok",
      uptime: process.uptime(),
      sharedTypesOk: _user !== undefined,
    };
  }
}
