import {
  Injectable,
  InternalServerErrorException,
  OnModuleInit,
} from "@nestjs/common";
import { createBrowserClient, type KixuSupabaseClient } from "@kixu/db";

/**
 * Anon-role Supabase client shared by every public endpoint.
 *
 * Public reads must run as `anon` (NOT service-role) so RLS enforces
 * published-only access automatically: the games policy restricts selects to
 * status = 'published', and game_plays allows anonymous inserts. Using
 * service-role here would leak draft and rejected games.
 */
@Injectable()
export class PublicSupabaseService implements OnModuleInit {
  private supabase!: KixuSupabaseClient;

  onModuleInit(): void {
    const { SUPABASE_URL, SUPABASE_ANON_KEY } = process.env;
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
      throw new InternalServerErrorException(
        "Missing Supabase env vars (SUPABASE_URL, SUPABASE_ANON_KEY).",
      );
    }
    this.supabase = createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }

  get client(): KixuSupabaseClient {
    return this.supabase;
  }
}
