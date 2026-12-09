import { type INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { type PrismaService } from '../src/prisma/prisma.service.js';
import { api, createTestApp, registerUser, resetDb } from './helpers/test-app.js';

describe('auth', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const http = () => api(app);

  beforeAll(async () => ({ app, prisma } = await createTestApp()));
  beforeEach(() => resetDb(prisma));
  afterAll(() => app.close());

  it('registers with default categories and a cash account', async () => {
    const { auth, body } = await registerUser(app, { email: 'Ali@Test.uz' });
    expect(body.user.email).toBe('ali@test.uz');
    const cats = await http().get('/api/categories').set(auth).expect(200);
    expect((cats.body as unknown[]).length).toBeGreaterThan(10);
    const accounts = await http().get('/api/accounts').set(auth).expect(200);
    expect(accounts.body).toMatchObject([{ name: 'Naqd', type: 'cash', balance: 0 }]);
  });

  it('rejects duplicate email and weak input with field errors', async () => {
    await registerUser(app, { email: 'a@test.uz' });
    await http().post('/api/auth/register').send({ name: 'X', email: 'a@test.uz', password: 'parol12345' }).expect(409);
    const bad = await http().post('/api/auth/register').send({ name: '', email: 'nope', password: '1' }).expect(400);
    expect(bad.body).toMatchObject({ code: 'validation_failed' });
    expect(Object.keys((bad.body as { fieldErrors: object }).fieldErrors)).toEqual(
      expect.arrayContaining(['name', 'email', 'password']),
    );
  });

  it('logs in, rejects a wrong password with the same error as an unknown email', async () => {
    await registerUser(app, { email: 'b@test.uz' });
    await http().post('/api/auth/login').send({ email: 'b@test.uz', password: 'parol12345' }).expect(200);
    const wrong = await http().post('/api/auth/login').send({ email: 'b@test.uz', password: 'xato-parol' }).expect(401);
    const unknown = await http().post('/api/auth/login').send({ email: 'no@test.uz', password: 'xato-parol' }).expect(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  it('requires a token on protected routes', async () => {
    await http().get('/api/me').expect(401);
    await http().get('/api/me').set('Authorization', 'Bearer garbage').expect(401);
  });

  it('rotates refresh tokens and revokes the family on reuse', async () => {
    const { body } = await registerUser(app);
    const first = await http().post('/api/auth/refresh').send({ refreshToken: body.refreshToken }).expect(200);
    const next = (first.body as { refreshToken: string }).refreshToken;
    expect(next).not.toBe(body.refreshToken);

    // Grace oynasidan keyin eski tokenni qayta ishlatish — o'g'irlik belgisi.
    await prisma.refreshToken.updateMany({ data: { revokedAt: new Date(Date.now() - 60_000) }, where: { revokedAt: { not: null } } });
    const reuse = await http().post('/api/auth/refresh').send({ refreshToken: body.refreshToken }).expect(401);
    expect(reuse.body).toMatchObject({ code: 'refresh_token_reused' });
    await http().post('/api/auth/refresh').send({ refreshToken: next }).expect(401);
  });

  it('password change invalidates old access tokens', async () => {
    const { auth } = await registerUser(app);
    const res = await http()
      .post('/api/auth/change-password')
      .set(auth)
      .send({ currentPassword: 'parol12345', newPassword: 'yangi-parol-123' })
      .expect(200);
    await http().get('/api/me').set(auth).expect(401);
    await http()
      .get('/api/me')
      .set('Authorization', `Bearer ${(res.body as { accessToken: string }).accessToken}`)
      .expect(200);
  });

  it('deletes the account with all data', async () => {
    const { auth, body } = await registerUser(app);
    await http().delete('/api/me').set(auth).expect(204);
    expect(await prisma.account.count({ where: { userId: body.user.id } })).toBe(0);
  });
});
