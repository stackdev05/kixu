import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import type { Request } from "express";

import { AuthService } from "../../auth/auth.service";

/**
 * Attaches the authenticated user to the request when a valid bearer token is
 * present, but never rejects: public endpoints work with or without auth.
 *
 * - No header / non-bearer header -> request.user = null
 * - Present but malformed/invalid token -> request.user = null (errors are
 *   swallowed; verification details are not exposed to anonymous callers)
 * - Valid token -> request.user = { id, email }
 */
@Injectable()
export class OptionalJwtGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const header = request.headers.authorization;

    request.user = null;

    if (header?.startsWith("Bearer ")) {
      const token = header.slice("Bearer ".length).trim();
      if (token) {
        try {
          request.user = await this.authService.verifyToken(token);
        } catch {
          request.user = null;
        }
      }
    }

    return true;
  }
}
