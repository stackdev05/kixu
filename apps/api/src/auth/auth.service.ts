import {
  Injectable,
  InternalServerErrorException,
  Logger,
  OnModuleInit,
  UnauthorizedException,
} from "@nestjs/common";
import { createServiceClient, type KixuSupabaseClient } from "@kixu/db";
import { createRemoteJWKSet, jwtVerify, type JWTPayload, type JWTVerifyGetKey } from "jose";

import type { JwtUser } from "./jwt-user.type";
import type { Profile } from "./auth.types";

const ADMIN_CACHE_TTL_MS = 60_000;

interface AdminCacheEntry {
  isAdmin: boolean;
  expiresAt: number;
}

interface SupabaseJwtPayload extends JWTPayload {
  email?: string;
}

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name);
  private readonly adminCache = new Map<string, AdminCacheEntry>();
  private jwks!: JWTVerifyGetKey;
  private issuer!: string;
  private supabase!: KixuSupabaseClient;

  onModuleInit(): void {
    const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new InternalServerErrorException(
        "Missing Supabase env vars (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY).",
      );
    }

    this.issuer = `${SUPABASE_URL}/auth/v1`;
    this.jwks = createRemoteJWKSet(new URL(`${this.issuer}/.well-known/jwks.json`));
    this.supabase = createServiceClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  }

  async verifyToken(token: string): Promise<JwtUser> {
    let payload: SupabaseJwtPayload;
    try {
      ({ payload } = await jwtVerify<SupabaseJwtPayload>(token, this.jwks, {
        issuer: this.issuer,
        audience: "authenticated",
      }));
    } catch (err) {
      this.logger.debug(`JWT verification failed: ${(err as Error).message}`);
      throw new UnauthorizedException("Invalid token");
    }

    if (!payload.sub) {
      throw new UnauthorizedException("Token missing subject");
    }

    return {
      id: payload.sub,
      email: payload.email ?? "",
    };
  }

  async isAdmin(userId: string): Promise<boolean> {
    const cached = this.adminCache.get(userId);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.isAdmin;
    }

    const { data, error } = await this.supabase
      .from("admin_users")
      .select("id")
      .eq("id", userId)
      .maybeSingle();

    if (error) {
      this.logger.error(`admin_users lookup failed for ${userId}: ${error.message}`);
      throw new InternalServerErrorException("Failed to check admin status");
    }

    const isAdmin = data !== null;
    this.adminCache.set(userId, { isAdmin, expiresAt: Date.now() + ADMIN_CACHE_TTL_MS });
    return isAdmin;
  }

  invalidateAdminCache(userId?: string): void {
    if (userId) {
      this.adminCache.delete(userId);
    } else {
      this.adminCache.clear();
    }
  }

  async getProfile(userId: string): Promise<Profile | null> {
    const { data, error } = await this.supabase
      .from("profiles")
      .select("display_name, avatar_url")
      .eq("id", userId)
      .maybeSingle();

    if (error) {
      this.logger.error(`profiles lookup failed for ${userId}: ${error.message}`);
      throw new InternalServerErrorException("Failed to load profile");
    }

    return data as Profile | null;
  }
}
