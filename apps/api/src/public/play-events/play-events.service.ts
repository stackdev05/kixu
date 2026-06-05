import { randomUUID } from "node:crypto";

import {
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import type { Database } from "@kixu/db";

import { PublicSupabaseService } from "../public-supabase.service";

type GamePlayInsert = Database["public"]["Tables"]["game_plays"]["Insert"];

@Injectable()
export class PlayEventsService {
  private readonly logger = new Logger(PlayEventsService.name);

  constructor(private readonly db: PublicSupabaseService) {}

  /**
   * Records a single play for a published game. The game_plays INSERT trigger
   * (increment_play_count) bumps games.play_count. session_id is server-generated
   * since the public API does not track client sessions.
   */
  async record(gameSlug: string, userId: string | null): Promise<void> {
    const { data: game, error: lookupError } = await this.db.client
      .from("games")
      .select("id")
      .eq("slug", gameSlug)
      .maybeSingle();

    if (lookupError) {
      this.logger.error(`play-event game lookup failed: ${lookupError.message}`);
      throw new InternalServerErrorException("Failed to record play");
    }
    if (!game) throw new NotFoundException("Game not found");

    const row: GamePlayInsert = {
      game_id: game.id,
      user_id: userId,
      session_id: randomUUID(),
      started_at: new Date().toISOString(),
      duration_seconds: null,
    };

    const { error: insertError } = await this.db.client.from("game_plays").insert(row);
    if (insertError) {
      this.logger.error(`play-event insert failed: ${insertError.message}`);
      throw new InternalServerErrorException("Failed to record play");
    }
  }
}
