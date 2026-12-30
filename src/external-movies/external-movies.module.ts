import { Module } from '@nestjs/common';
import { HttpClientModule } from '@nestjs/http-client';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ExternalMoviesController } from './external-movies.controller';
import { ExternalMoviesService } from './external-movies.service';

@Module({
  imports: [
    HttpClientModule.registerAsync({
      name: 'tmdb',
      imports: [ConfigModule],
      inject: [ConfigService],

      useFactory: (config: ConfigService) => ({
        baseUrl: 'https://api.themoviedb.org/3',

        headers: {
          Authorization: `Bearer ${config.getOrThrow<string>('TMDB_API_TOKEN')}`,
          accept: 'application/json',
        },

        timeout: '5s',

        retry: {
          attempts: 3,
          methods: ['GET'],
          statusCodes: [429, 500, 502, 503, 504],
        },
      }),
    }),
  ],

  controllers: [ExternalMoviesController],
  providers: [ExternalMoviesService],
})
export class ExternalMoviesModule {}
