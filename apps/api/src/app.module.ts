import { Module } from "@nestjs/common";

import { AuthModule } from "./auth/auth.module";
import { CategoriesModule } from "./categories/categories.module";
import { GamesModule } from "./games/games.module";
import { HealthController } from "./health/health.controller";
import { TagsModule } from "./tags/tags.module";

@Module({
  imports: [AuthModule, CategoriesModule, TagsModule, GamesModule],
  controllers: [HealthController],
  providers: [],
})
export class AppModule {}
