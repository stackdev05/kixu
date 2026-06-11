import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { AdminGuard } from '../../auth/admin.guard';
import { JwtAuthGuard } from '../../auth/auth.guard';
import { DashboardService } from './dashboard.service';
import { DashboardStatsResponse } from './dto/dashboard-stats.response';

@ApiTags("admin/dashboard")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, AdminGuard)
@Controller('admin/dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Catalog and provider overview for the admin dashboard.' })
  @ApiOkResponse({ type: DashboardStatsResponse })
  getStats(): Promise<DashboardStatsResponse> {
    return this.dashboard.getStats();
  }
}
