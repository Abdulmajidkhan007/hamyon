import 'reflect-metadata';
import { type INestApplication } from '@nestjs/common';
import { type NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { type AuthResponseDto } from '@hamyon/shared';
import request from 'supertest';
import { configureApp } from '../../src/app.factory.js';
import { AppModule } from '../../src/app.module.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';

export async function createTestApp(): Promise<{ app: INestApplication; prisma: PrismaService }> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>({ bodyParser: false, logger: false });
  configureApp(app);
  await app.init();
  return { app, prisma: app.get(PrismaService) };
}

export async function resetDb(prisma: PrismaService): Promise<void> {
  await prisma.$executeRawUnsafe('TRUNCATE "User" CASCADE');
}

/** supertest klienti (getHttpServer() `any` qaytaradi — bir joyda tiplaymiz). */
export const api = (app: INestApplication) => request(app.getHttpServer() as Parameters<typeof request>[0]);

let seq = 0;

/** Yangi foydalanuvchi ro'yxatdan o'tkazadi va `Authorization` sarlavhasini qaytaradi. */
export async function registerUser(
  app: INestApplication,
  overrides: Partial<{ email: string; password: string; currency: string }> = {},
): Promise<{ auth: { Authorization: string }; body: AuthResponseDto }> {
  const res = await api(app)
    .post('/api/auth/register')
    .send({ name: 'Test', email: `user${++seq}@test.uz`, password: 'parol12345', ...overrides })
    .expect(201);
  const body = res.body as AuthResponseDto;
  return { auth: { Authorization: `Bearer ${body.accessToken}` }, body };
}
