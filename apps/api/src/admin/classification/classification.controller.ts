import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { AdminGuard } from '../../auth/admin.guard';
import { JwtAuthGuard } from '../../auth/auth.guard';
import { CurrentUser } from '../../auth/current-user.decorator';
import type { JwtUser } from '../../auth/jwt-user.type';
import { ClassificationService } from './classification.service';
import { StartClassificationRunDto } from './dto/start-classification-run.dto';
import { ListClassificationRunsQueryDto } from './dto/list-classification-runs.query';
import {
  ClassificationRunResponse,
  ListClassificationRunsResponse,
  StartClassificationRunResponse,
} from './dto/classification-run.response';
import { ClassificationStatusResponse } from './dto/classification-status.response';
import { ListMappingsQueryDto } from './dto/list-mappings.query';
import { ListMappingsResponse, MappingResponse } from './dto/mapping.response';
import { MappingsSummaryResponse } from './dto/mappings-summary.response';
import { OverrideMappingDto } from './dto/override-mapping.dto';

@ApiTags("admin/classification")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, AdminGuard)
@Controller('admin/classification')
export class ClassificationController {
  constructor(private readonly classification: ClassificationService) {}

  @Post('runs')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Trigger a classification run (generate or calculate).' })
  @ApiAcceptedResponse({ type: StartClassificationRunResponse })
  @ApiConflictResponse({ description: 'A classification run is already in progress.' })
  async startRun(
    @Body() dto: StartClassificationRunDto,
    @CurrentUser() user: JwtUser,
  ): Promise<StartClassificationRunResponse> {
    const id = await this.classification.startRun(dto.kind, user.id);
    return { id, kind: dto.kind, status: 'running' };
  }

  @Get('runs')
  @ApiOperation({ summary: 'List classification runs with optional filters and pagination.' })
  @ApiOkResponse({ type: ListClassificationRunsResponse })
  listRuns(@Query() query: ListClassificationRunsQueryDto): Promise<ListClassificationRunsResponse> {
    return this.classification.listRuns(query);
  }

  @Get('status')
  @ApiOperation({ summary: 'Staleness report and the latest run per kind.' })
  @ApiOkResponse({ type: ClassificationStatusResponse })
  getStatus(): Promise<ClassificationStatusResponse> {
    return this.classification.getStatus();
  }

  @Get('mappings')
  @ApiOperation({ summary: 'List tag->category mappings (or unmapped tags).' })
  @ApiOkResponse({ type: ListMappingsResponse })
  listMappings(@Query() query: ListMappingsQueryDto): Promise<ListMappingsResponse> {
    return this.classification.listMappings(query);
  }

  @Get('mappings/summary')
  @ApiOperation({ summary: 'Mapping counts per category, plus null and unmapped totals.' })
  @ApiOkResponse({ type: MappingsSummaryResponse })
  getMappingsSummary(): Promise<MappingsSummaryResponse> {
    return this.classification.getMappingsSummary();
  }

  @Patch('mappings/:tagId')
  @ApiOperation({ summary: 'Manually set a tag mapping (preserved across generations).' })
  @ApiOkResponse({ type: MappingResponse })
  @ApiNotFoundResponse({ description: 'Tag not found.' })
  overrideMapping(
    @Param('tagId', ParseUUIDPipe) tagId: string,
    @Body() dto: OverrideMappingDto,
  ): Promise<MappingResponse> {
    return this.classification.overrideTagMapping(tagId, dto.categoryId);
  }

  @Delete('mappings/:tagId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Clear a tag mapping (reset to auto; re-created on next generation).' })
  @ApiNoContentResponse({ description: 'Mapping cleared.' })
  async clearMapping(@Param('tagId', ParseUUIDPipe) tagId: string): Promise<void> {
    await this.classification.clearTagMapping(tagId);
  }

  @Get('runs/:id')
  @ApiOperation({ summary: 'Get a single classification run by ID.' })
  @ApiOkResponse({ type: ClassificationRunResponse })
  @ApiNotFoundResponse({ description: 'Run not found.' })
  getRun(@Param('id', ParseUUIDPipe) id: string): Promise<ClassificationRunResponse> {
    return this.classification.getRun(id);
  }
}
