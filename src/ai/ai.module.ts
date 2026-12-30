import { Module } from '@nestjs/common';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { AiToolsModule } from './tools/ai-tools.module';
import { AiAuthorizationService } from './authorization/ai-authorization.service';

@Module({
  imports: [AiToolsModule],
  controllers: [AiController],
  providers: [AiService, AiAuthorizationService],
})
export class AiModule {}
