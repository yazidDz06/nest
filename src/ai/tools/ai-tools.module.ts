import { Module } from '@nestjs/common';
import { AiToolsService } from './ai-tools.service';
import { FilmModule } from '../../film/film.module';
import { AiAuthorizationService } from '../authorization/ai-authorization.service';

@Module({
  imports: [FilmModule],//we need it to execute methods
  providers: [AiToolsService, AiAuthorizationService],
  exports: [AiToolsService, AiAuthorizationService],//ai service will need this service
  //to generate responses based on the film data
})
export class AiToolsModule {}