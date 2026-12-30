import { Test, TestingModule } from '@nestjs/testing';
import { ExternalMoviesController } from './external-movies.controller';
import { ExternalMoviesService } from './external-movies.service';

describe('ExternalMoviesController', () => {
  let controller: ExternalMoviesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ExternalMoviesController],
      providers: [ExternalMoviesService],
    }).compile();

    controller = module.get<ExternalMoviesController>(ExternalMoviesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
