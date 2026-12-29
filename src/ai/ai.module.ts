import { Module } from '@nestjs/common';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { AiToolsModule } from './tools/ai-tools.module';

@Module({
  imports: [AiToolsModule],
  controllers: [AiController],
  providers: [AiService],
})
export class AiModule {}
