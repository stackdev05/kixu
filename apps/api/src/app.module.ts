import { Module } from "@nestjs/common";

import { AuthModule } from "./auth/auth.module";
import { CategoriesModule } from "./categories/categories.module";
import { HealthController } from "./health/health.controller";

@Module({
  imports: [AuthModule, CategoriesModule],
  controllers: [HealthController],
  providers: [],
})
export class AppModule {}
