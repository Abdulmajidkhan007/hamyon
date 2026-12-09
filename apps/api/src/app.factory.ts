import { type INestApplication } from '@nestjs/common';
import { type NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { ENV } from './config/config.module.js';
import { type Env } from './config/env.js';

/** main.ts va e2e testlar uchun umumiy HTTP sozlamasi. */
export function configureApp(app: NestExpressApplication): INestApplication {
  const env = app.get<Env>(ENV);
  app.use(helmet());
  app.set('trust proxy', 1);
  app.useBodyParser('json', { limit: '100kb' });
  app.setGlobalPrefix('api');
  app.enableCors({ origin: env.CORS_ORIGINS.length > 0 ? env.CORS_ORIGINS : false });
  app.enableShutdownHooks();
  return app;
}
