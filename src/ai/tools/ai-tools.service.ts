import { Injectable } from '@nestjs/common';
import { FilmService } from '../../film/film.service';
import { NotFoundException } from '@nestjs/common';

@Injectable()
export class AiToolsService {
    constructor(private readonly filmService: FilmService) { }

    async getAvailableMovies() {
        return this.filmService.findAll();
    }


    async getMovieDetails(filmId: number) {
        return this.filmService.findOne(filmId);
    }



    async executeTool(call: {
        name?: string;
        args?: Record<string, unknown>;
    }) {
        try {
            switch (call.name) {
                case 'get_available_movies':
                    return await this.getAvailableMovies();

                case 'get_movie_details':
                    return await this.getMovieDetails(
                        call.args?.filmId as number,
                    );

                default:
                    throw new Error(`Unknown AI tool: ${call.name}`);
            }
        } catch (error) {
            if (error instanceof NotFoundException) {
                return {
                    success: false,
                    error: error.message,
                };
            }

            throw error;
        }
    }


}