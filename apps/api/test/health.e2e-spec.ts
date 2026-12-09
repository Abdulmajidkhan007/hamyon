import { type INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { api, createTestApp } from './helpers/test-app.js';

let app: INestApplication;
beforeAll(async () => ({ app } = await createTestApp()));
afterAll(() => app.close());

it('GET /api/health is public', async () => {
  const res = await api(app).get('/api/health').expect(200);
  expect(res.body).toEqual({ status: 'ok' });
  expect(res.headers['x-content-type-options']).toBe('nosniff');
});
