import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module';
import { IngestController } from './ingest.controller';
import { IngestService } from './ingest.service';
import { RunRecorderService } from './core/run-recorder.service';
import { SlugService } from './core/slug.service';
import { TaxonomyService } from './core/taxonomy.service';
import { UpsertService } from './core/upsert.service';
import { HttpService } from './core/http.service';
import { DevelopersService } from './core/developers.service';
import { GamePixProvider } from './providers/gamepix/gamepix.provider';
import { GameDistributionProvider } from './providers/gamedistribution/gamedistribution.provider';
import { GameMonetizeProvider } from './providers/gamemonetize/gamemonetize.provider';
import {
  GAMEDISTRIBUTION_PROVIDER,
  GAMEMONETIZE_PROVIDER,
  GAMEPIX_PROVIDER,
} from './providers/provider.token';

@Module({
  imports: [AuthModule],
  controllers: [IngestController],
  providers: [
    IngestService,
    RunRecorderService,
    SlugService,
    TaxonomyService,
    UpsertService,
    HttpService,
    DevelopersService,
    { provide: GAMEPIX_PROVIDER, useClass: GamePixProvider },
    { provide: GAMEDISTRIBUTION_PROVIDER, useClass: GameDistributionProvider },
    { provide: GAMEMONETIZE_PROVIDER, useClass: GameMonetizeProvider },
  ],
})
export class IngestModule {}
