import { Module } from "@nestjs/common";
import { ThrottlerModule } from "@nestjs/throttler";

import { AuthModule } from "../auth/auth.module";
import { OptionalJwtGuard } from "./auth/optional-jwt.guard";
import { PublicCategoriesController } from "./categories/public-categories.controller";
import { PublicCategoriesService } from "./categories/public-categories.service";
import { PublicDevelopersController } from "./developers/public-developers.controller";
import { PublicDevelopersService } from "./developers/public-developers.service";
import { PublicGamesController } from "./games/public-games.controller";
import { PublicGamesService } from "./games/public-games.service";
import { LayoutController } from "./layout/layout.controller";
import { LayoutService } from "./layout/layout.service";
import { PlayEventsController } from "./play-events/play-events.controller";
import { PlayEventsService } from "./play-events/play-events.service";
import { PublicSupabaseService } from "./public-supabase.service";
import { SearchController } from "./search/search.controller";
import { SearchService } from "./search/search.service";

@Module({
  imports: [
    AuthModule,
    ThrottlerModule.forRoot({
      throttlers: [
        {
          name: "play-events",
          ttl: 60_000,
          limit: 60,
        },
      ],
      errorMessage: "Too many requests",
    }),
  ],
  controllers: [
    PublicGamesController,
    PublicCategoriesController,
    PublicDevelopersController,
    PlayEventsController,
    SearchController,
    LayoutController,
  ],
  providers: [
    PublicSupabaseService,
    PublicGamesService,
    PublicCategoriesService,
    PublicDevelopersService,
    PlayEventsService,
    SearchService,
    LayoutService,
    OptionalJwtGuard,
  ],
})
export class PublicModule {}
