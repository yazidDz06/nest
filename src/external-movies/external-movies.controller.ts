import { Controller, Get, Query } from '@nestjs/common';
import { ExternalMoviesService } from './external-movies.service';

@Controller('external-movies')
export class ExternalMoviesController {
  constructor(
    private readonly externalMoviesService: ExternalMoviesService,
  ) {}

  @Get('search')
  searchMovies(@Query('query') query: string): Promise<unknown> {
    console.log('Received search query:', query);
    return this.externalMoviesService.searchMovies(query);
  }
}