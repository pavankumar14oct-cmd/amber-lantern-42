import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module.js';
import { config } from './config.js';

export async function createApp() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { rawBody: true, logger: config().NODE_ENV === 'test' ? ['error'] : undefined });
  app.set('trust proxy', config().TRUST_PROXY_HOPS); // 1 behind the ALB, 2 behind CloudFront + ALB
  app.disable('x-powered-by');
  app.use(cookieParser());
  app.useBodyParser('text', { type: 'text/plain', limit: '256kb' }); // SNS posts JSON as text/plain (SES bounce webhook)
  app.enableCors({ origin: config().APP_URL, credentials: true });
  if (config().API_BASE_PATH) app.setGlobalPrefix(config().API_BASE_PATH);
  app.enableShutdownHooks();
  return app;
}
