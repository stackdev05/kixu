import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UploadedFile,
  UseFilters,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { MulterExceptionFilter } from './multer-exception.filter';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import {
  ApiAcceptedResponse,
  ApiBody,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiConsumes,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { AdminGuard } from '../../auth/admin.guard';
import { JwtAuthGuard } from '../../auth/auth.guard';
import { CurrentUser } from '../../auth/current-user.decorator';
import type { JwtUser } from '../../auth/jwt-user.type';
import { IngestService } from './ingest.service';
import { StartRunDto } from './dto/start-run.dto';
import { ListRunsQueryDto } from './dto/list-runs.query';
import {
  IngestRunResponse,
  ListRunsResponse,
  StartRunResponse,
} from './dto/ingest-run.response';
import { GAMEDISTRIBUTION_CONFIG } from './providers/gamedistribution/gamedistribution.config';
import { parseGameDistributionFile } from './providers/gamedistribution/gamedistribution.parser';

@ApiTags("admin/ingest")
@ApiBearerAuth()
@UseFilters(MulterExceptionFilter)
@UseGuards(JwtAuthGuard, AdminGuard)
@Controller('admin/ingest')
export class IngestController {
  constructor(private readonly ingest: IngestService) {}

  @Post('runs')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiConsumes('multipart/form-data', 'application/json')
  @ApiOperation({ summary: 'Trigger an ingest run for a provider.' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        provider: { type: 'string', enum: ['gamepix', 'gamedistribution', 'gamemonetize'] },
        file: { type: 'string', format: 'binary', description: 'Required for gamedistribution' },
      },
      required: ['provider'],
    },
  })
  @ApiAcceptedResponse({ type: StartRunResponse })
  @ApiConflictResponse({ description: 'A run for this provider is already in progress.' })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: GAMEDISTRIBUTION_CONFIG.maxUploadBytes },
    }),
  )
  async startRun(
    @Body() dto: StartRunDto,
    @CurrentUser() user: JwtUser,
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<StartRunResponse> {
    if (dto.provider === 'gamedistribution') {
      if (!file) throw new BadRequestException('A JSON file is required for GameDistribution');
      if (file.mimetype !== 'application/json' && !file.originalname.endsWith('.json')) {
        throw new BadRequestException('File must be JSON (.json)');
      }
      const input = parseGameDistributionFile(file.buffer.toString('utf-8'));
      const id = await this.ingest.startRun(dto.provider, user.id, input);
      return { id, provider: dto.provider, status: 'running' };
    }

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
