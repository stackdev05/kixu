import { Controller, Get, UseGuards } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";

import { AuthService } from "./auth.service";
import { JwtAuthGuard } from "./auth.guard";
import { CurrentUser } from "./current-user.decorator";
import { AuthMeResponse, UnauthorizedResponse } from "./dto/auth-me.response";
import type { JwtUser } from "./jwt-user.type";

@ApiTags("auth")
@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get("me")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Return the authenticated user, profile, and admin status." })
  @ApiOkResponse({ type: AuthMeResponse })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponse })
  async me(@CurrentUser() user: JwtUser): Promise<AuthMeResponse> {
    const [isAdmin, profile] = await Promise.all([
      this.authService.isAdmin(user.id),
      this.authService.getProfile(user.id),
    ]);

    return {
      user: { id: user.id, email: user.email },
      isAdmin,
      profile,
    };
  }
}
