import { Module } from '@nestjs/common';
import { AiToolsService } from './ai-tools.service';
import { FilmModule } from '../../film/film.module';

@Module({
  imports: [FilmModule],//we need it to execute methods
  providers: [AiToolsService],
  exports: [AiToolsService],//ai service will need this service
  //to generate responses based on the film data
})
export class AiToolsModule {}