import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma.module';
import { UsersModule } from './users/users.module';
import { AuthenticationModule } from './auth/auth.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CloudinaryModule } from './cloudinary/cloudinary.module';
import { UploadModule } from './upload/upload.module';
import { FilmModule } from './film/film.module';
import { StripeModule } from './stripe/stripe.module';
import { CacheModule } from '@nestjs/cache-manager';
import { redisStore } from 'cache-manager-redis-yet';
import { PaymentsModule } from './payment/payment.module';

import { PurchasesModule } from './purschases/purschases.module';
import { ChatModule } from './chat/chat.module';
import { StatsModule } from './stats/stats.module';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { AiModule } from './ai/ai.module';
import { envSchema } from './config/env.validation';
import { ExternalMoviesModule } from './external-movies/external-movies.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true,
      validate: (config) => envSchema.parse(config)
     }),
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: 100,
      },
    ]),

    //  Cache avec Redis
    CacheModule.registerAsync({
      isGlobal: true,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => ({
        store: await redisStore({
          socket: {
            host: configService.get<string>('REDIS_HOST'),
            port: configService.get<number>('REDIS_PORT'),
          },
          //ttl optionnel
        }),
      }),
    }),

    PrismaModule,
    UsersModule,
    AuthenticationModule,
    CloudinaryModule,
    UploadModule,
    FilmModule,
    StripeModule,
    PaymentsModule,
    ChatModule,
    PurchasesModule,
    StatsModule,
    AiModule,
    ExternalMoviesModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
