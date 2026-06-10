import { Module } from "@nestjs/common";

import { AdminLayoutModule } from "./admin-layout/admin-layout.module";
import { AuthModule } from "./auth/auth.module";
import { CategoriesModule } from "./categories/categories.module";
import { ClassificationModule } from "./classification/classification.module";
import { DashboardModule } from "./dashboard/dashboard.module";
import { GamesModule } from "./games/games.module";
import { HealthController } from "./health/health.controller";
import { IngestModule } from "./ingest/ingest.module";
import { PublicModule } from "./public/public.module";
import { TagsModule } from "./tags/tags.module";

@Module({
  imports: [AuthModule, CategoriesModule, TagsModule, GamesModule, IngestModule, DashboardModule, ClassificationModule, PublicModule, AdminLayoutModule],
  controllers: [HealthController],
  providers: [],
})
export class AppModule {}
