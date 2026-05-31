import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { AdminGuard } from '../auth/admin.guard';
import { JwtAuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { JwtUser } from '../auth/jwt-user.type';
import { IngestService } from './ingest.service';
import { StartRunDto } from './dto/start-run.dto';
import { ListRunsQueryDto } from './dto/list-runs.query';
import {
  IngestRunResponse,
  ListRunsResponse,
  StartRunResponse,
} from './dto/ingest-run.response';

@ApiTags('ingest')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, AdminGuard)
@Controller('admin/ingest')
export class IngestController {
  constructor(private readonly ingest: IngestService) {}

  @Post('runs')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Trigger an ingest run for a provider.' })
  @ApiAcceptedResponse({ type: StartRunResponse })
  @ApiConflictResponse({ description: 'A run for this provider is already in progress.' })
  async startRun(
    @Body() dto: StartRunDto,
    @CurrentUser() user: JwtUser,
  ): Promise<StartRunResponse> {
    const id = await this.ingest.startRun(dto.provider, user.id);
    return { id, provider: dto.provider, status: 'running' };
  }

  @Get('runs')
  @ApiOperation({ summary: 'List ingest runs with optional filters and pagination.' })
  @ApiOkResponse({ type: ListRunsResponse })
  listRuns(@Query() query: ListRunsQueryDto): Promise<ListRunsResponse> {
    return this.ingest.listRuns(query);
  }

  @Get('runs/:id')
  @ApiOperation({ summary: 'Get a single ingest run by ID.' })
  @ApiOkResponse({ type: IngestRunResponse })
  @ApiNotFoundResponse({ description: 'Run not found.' })
  getRun(@Param('id', ParseUUIDPipe) id: string): Promise<IngestRunResponse> {
    return this.ingest.getRun(id);
  }
}
