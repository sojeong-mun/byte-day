import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import { Env } from './config/env';

// main.ts와 통합 테스트가 같은 보안 설정으로 앱을 띄우도록 한곳에서 구성한다
export function configureApp(app: INestApplication) {
  const config = app.get<ConfigService<Env, true>>(ConfigService);
  const isProduction = config.get('NODE_ENV', { infer: true }) === 'production';

  // Swagger UI는 인라인 스크립트를 쓰므로 Swagger를 여는 개발 환경에서만 CSP를 끈다
  app.use(helmet({ contentSecurityPolicy: isProduction }));
  app.setGlobalPrefix('v1');
  app.enableShutdownHooks();
  return { config, isProduction };
}
