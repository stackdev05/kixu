import type { JwtUser } from "../auth/jwt-user.type";

declare global {
  namespace Express {
    interface Request {
      user?: JwtUser | null;
    }
  }
}

export {};
