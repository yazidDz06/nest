import { Injectable, BadRequestException, Inject } from '@nestjs/common';
import { HttpClient, InjectHttpClient} from '@nestjs/http-client';

interface TmdbMovie {
  id: number;
  title: string;
  overview: string;
  release_date: string;
  vote_average: number;
}

interface TmdbSearchResponse {
  page: number;
  results: TmdbMovie[];
  total_pages: number;
  total_results: number;
}

@Injectable()
export class ExternalMoviesService {
  constructor(
    @InjectHttpClient('tmdb')
    private readonly http: HttpClient,
  ) {}

  async searchMovies(query: string) {
  if (!query?.trim()) {
    throw new BadRequestException('Search query is required');
  }

  try {
    

    const response = await this.http.get<TmdbSearchResponse>(
      '/search/movie',
      {
        query: {
          query: query.trim(),
        },
      },
    );

    

    return response.data;
  } catch (error) {
    
    throw error;
  }
}
}