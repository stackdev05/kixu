import { Module } from "@nestjs/common";

import { AuthModule } from "../auth/auth.module";

import { AdminLayoutController } from "./admin-layout.controller";
import { AdminLayoutService } from "./admin-layout.service";

@Module({
  imports: [AuthModule],
  controllers: [AdminLayoutController],
  providers: [AdminLayoutService],
})
export class AdminLayoutModule {}
