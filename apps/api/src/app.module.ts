import { Module } from "@nestjs/common";

import { CategoriesModule } from "./admin/categories/categories.module";
import { ClassificationModule } from "./admin/classification/classification.module";
import { DashboardModule } from "./admin/dashboard/dashboard.module";
import { GamesModule } from "./admin/games/games.module";
import { IngestModule } from "./admin/ingest/ingest.module";
import { AdminLayoutModule } from "./admin/layout/layout.module";
import { TagsModule } from "./admin/tags/tags.module";
import { AuthModule } from "./auth/auth.module";
import { HealthController } from "./health/health.controller";
import { PublicModule } from "./public/public.module";

@Module({
  imports: [AuthModule, CategoriesModule, TagsModule, GamesModule, IngestModule, DashboardModule, ClassificationModule, PublicModule, AdminLayoutModule],
  controllers: [HealthController],
  providers: [],
})
export class AppModule {}
