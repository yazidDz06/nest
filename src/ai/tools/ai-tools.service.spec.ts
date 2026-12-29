import { Test, TestingModule } from '@nestjs/testing';
import { FilmService } from '../../film/film.service';
import { AiToolsService } from './ai-tools.service';

jest.mock('../../film/film.service', () => ({
  FilmService: class FilmService {},
}));

describe('AiToolsService', () => {
  let service: AiToolsService;
  let filmService: {
    findAll: jest.Mock;
    findOne: jest.Mock;
  };

  beforeEach(async () => {
    filmService = {
      findAll: jest.fn(),
      findOne: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AiToolsService,
        { provide: FilmService, useValue: filmService },
      ],
    }).compile();

    service = module.get<AiToolsService>(AiToolsService);
  });

  it('gets movie details for a valid film id', async () => {
    const movie = { id: 2, title: 'Movie' };
    filmService.findOne.mockResolvedValue(movie);

    await expect(
      service.executeTool({
        name: 'get_movie_details',
        args: { filmId: 2 },
      }),
    ).resolves.toBe(movie);
    expect(filmService.findOne).toHaveBeenCalledWith(2);
  });

  it.each([
    ['a string film id', { filmId: 'hello' }],
    ['a negative film id', { filmId: -2 }],
    ['an unexpected argument', { filmId: 2, isAdmin: true }],
  ])('rejects %s', async (_description, args) => {
    await expect(
      service.executeTool({
        name: 'get_movie_details',
        args,
      }),
    ).resolves.toEqual({
      success: false,
      error: 'Invalid tool arguments',
    });
    expect(filmService.findOne).not.toHaveBeenCalled();
  });
});
