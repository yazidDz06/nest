
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Role } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { GetMovieDetailsDto } from '../dto/get-movie-details.dto';
import {
  AiAuthenticatedUser,
  AiAuthorizationService,
} from '../authorization/ai-authorization.service';

import { FilmService } from '../../film/film.service';

@Injectable()
export class AiToolsService {
  constructor(
    private readonly filmService: FilmService,
    private readonly authorizationService: AiAuthorizationService,
  ) {}

  private async validateArgs<T extends object>(
    dtoClass: new () => T,
    args: unknown,
  ): Promise<T> {
    if (
      typeof args !== 'object' ||
      args === null ||
      Array.isArray(args)
    ) {
      throw new BadRequestException('Invalid tool arguments');
    }

    const dto = plainToInstance(dtoClass, args);

    const errors = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });

    if (errors.length > 0) {
      throw new BadRequestException('Invalid tool arguments');
    }

    return dto;
  }

  async getAvailableMovies() {
    return this.filmService.findAll();
  }

  async getMovieDetails(filmId: number) {
    return this.filmService.findOne(filmId);
  }

  async executeTool(
    call: {
      name?: string;
      args?: Record<string, unknown>;
    },
    user: AiAuthenticatedUser,
  ) {
    try {
      switch (call.name) {
        case 'get_available_movies': {
          this.authorizationService.authorize(user, [
            Role.USER,
            Role.ADMIN,
          ]);

          return await this.getAvailableMovies();
        }

        case 'get_movie_details': {
          this.authorizationService.authorize(user, [
            Role.USER,
            Role.ADMIN,
          ]);

          const dto = await this.validateArgs(
            GetMovieDetailsDto,
            call.args,
          );

          return await this.getMovieDetails(dto.filmId);
        }

        default:
          throw new BadRequestException('Unknown AI tool');
      }
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        return {
          success: false,
          error: error.message,
        };
      }

      throw error;
    }
  }
}
