import { Injectable } from '@nestjs/common';
import { FilmService } from '../../film/film.service';

@Injectable()
export class AiToolsService {
    constructor(private readonly filmService: FilmService) { }

    async getAvailableMovies() {
        return this.filmService.findAll();
    }
}