import { createParamDecorator, ExecutionContext, InternalServerErrorException } from "@nestjs/common";
import type { Request } from "express";

import type { JwtUser } from "./jwt-user.type";

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): JwtUser => {
    const request = ctx.switchToHttp().getRequest<Request>();
    if (!request.user) {
      throw new InternalServerErrorException(
        "CurrentUser used on a route without JwtAuthGuard",
      );
    }
    return request.user;
  },
);
