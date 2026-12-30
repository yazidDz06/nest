import { Test, TestingModule } from '@nestjs/testing';
import { ExternalMoviesService } from './external-movies.service';

describe('ExternalMoviesService', () => {
  let service: ExternalMoviesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ExternalMoviesService],
    }).compile();

    service = module.get<ExternalMoviesService>(ExternalMoviesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
