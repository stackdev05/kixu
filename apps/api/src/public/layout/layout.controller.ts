import { Controller, Get } from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";

import { LandingLayoutResponse } from "./dto/layout-response";
import { LayoutService } from "./layout.service";

@ApiTags("public-layout")
@Controller("layout")
export class LayoutController {
  constructor(private readonly layout: LayoutService) {}

  @Get("landing")
  @ApiOperation({ summary: "Resolved landing page layout (admin-managed tiles)." })
  @ApiOkResponse({ type: LandingLayoutResponse })
  getLanding(): Promise<LandingLayoutResponse> {
    return this.layout.getLandingLayout();
  }
}
