import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { CatalogModule } from './catalog/catalog.module';
import { CommonModule } from './common/common.module';
import { RateLimitModule } from './common/rate-limit.module';
import { validateEnv } from './config/env';
import { HealthController } from './health/health.controller';
import { LearningModule } from './learning/learning.module';
import { NotificationModule } from './notification/notification.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    CommonModule,
    PrismaModule,
    RateLimitModule,
    AuthModule,
    CatalogModule,
    LearningModule,
    NotificationModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
