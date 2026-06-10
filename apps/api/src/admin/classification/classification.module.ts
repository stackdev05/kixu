import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module';
import { ClassificationController } from './classification.controller';
import { ClassificationService } from './classification.service';
import { OpenAiService } from './core/openai.service';
import { MappingGeneratorService } from './core/mapping-generator.service';
import { GameCalculatorService } from './core/game-calculator.service';
import { RunRecorderService } from './core/run-recorder.service';
import { StateService } from './core/state.service';

@Module({
  imports: [AuthModule],
  controllers: [ClassificationController],
  providers: [
    ClassificationService,
    OpenAiService,
    MappingGeneratorService,
    GameCalculatorService,
    RunRecorderService,
    StateService,
  ],
})
export class ClassificationModule {}
