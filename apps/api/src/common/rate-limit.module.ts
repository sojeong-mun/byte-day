import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuthController } from '../auth/auth.controller';
import { Env } from '../config/env';

const MINUTE_MS = 60_000;

// 기본 메모리 저장소라 서버 인스턴스별로 따로 센다. 여러 대로 늘리면 Redis 저장소로 교체
@Module({
  imports: [
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        errorMessage: '요청이 너무 많아요. 잠시 후 다시 시도해 주세요.',
        throttlers: [
          { name: 'default', ttl: MINUTE_MS, limit: config.get('RATE_LIMIT_PER_MINUTE', { infer: true }) },
          {
            name: 'auth',
            ttl: MINUTE_MS,
            limit: config.get('AUTH_RATE_LIMIT_PER_MINUTE', { infer: true }),
            skipIf: (context) => context.getClass() !== AuthController,
          },
        ],
      }),
    }),
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class RateLimitModule {}
