import { type INestApplication } from '@nestjs/common';
import { type AccountDto, type BudgetDto, type CategoryDto, type Page, type SummaryDto, type TransactionDto } from '@hamyon/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { type PrismaService } from '../src/prisma/prisma.service.js';
import { api, createTestApp, registerUser, resetDb } from './helpers/test-app.js';

describe('accounts, transactions, budgets, analytics', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let auth: { Authorization: string };
  let cash: AccountDto;
  let categories: CategoryDto[];
  const http = () => api(app);
  const cat = (name: string): string => {
    const c = categories.find((x) => x.name === name);
    if (!c) throw new Error(name);
    return c.id;
  };

  beforeAll(async () => ({ app, prisma } = await createTestApp()));
  beforeEach(async () => {
    await resetDb(prisma);
    ({ auth } = await registerUser(app));
    cash = ((await http().get('/api/accounts').set(auth)).body as AccountDto[])[0]!;
    categories = (await http().get('/api/categories').set(auth)).body as CategoryDto[];
  });
  afterAll(() => app.close());

  it('computes balances from income, expense and transfers', async () => {
    const card = (
      await http()
        .post('/api/accounts')
        .set(auth)
        .send({ name: 'Humo', type: 'card', currency: 'UZS', initialBalance: 1_000_000 })
        .expect(201)
    ).body as AccountDto;

    const tx = (body: object) => http().post('/api/transactions').set(auth).send({ date: '2026-12-01', ...body }).expect(201);
    await tx({ kind: 'income', amount: 5_000_000, accountId: card.id, categoryId: cat('Oylik') });
    await tx({ kind: 'expense', amount: 150_000, accountId: card.id, categoryId: cat('Transport') });
    await tx({ kind: 'transfer', amount: 300_000, accountId: card.id, toAccountId: cash.id });

    const accounts = (await http().get('/api/accounts').set(auth).expect(200)).body as AccountDto[];
    expect(accounts.find((a) => a.id === card.id)?.balance).toBe(5_550_000);
    expect(accounts.find((a) => a.id === cash.id)?.balance).toBe(300_000);
  });

  it('rejects a category of the wrong kind and foreign accounts', async () => {
    const bad = await http()
      .post('/api/transactions')
      .set(auth)
      .send({ kind: 'expense', amount: 1000, accountId: cash.id, categoryId: cat('Oylik'), date: '2026-12-01' })
      .expect(400);
    expect(bad.body).toMatchObject({ code: 'category_kind_mismatch' });

    const other = await registerUser(app);
    await http()
      .post('/api/transactions')
      .set(other.auth)
      .send({ kind: 'expense', amount: 1000, accountId: cash.id, date: '2026-12-01' })
      .expect(404);
  });

  it('quick entry parses several items with dates and categories', async () => {
    const res = await http()
      .post('/api/transactions/quick')
      .set(auth)
      .send({ text: 'kecha 27000ga taksi, 31000ga non; +5 mln oylik', accountId: cash.id, today: '2026-12-09' })
      .expect(201);
    const items = res.body as TransactionDto[];
    expect(items.map((t) => [t.kind, t.amount, t.date])).toEqual([
      ['expense', 27000, '2026-12-08'],
      ['expense', 31000, '2026-12-08'],
      ['income', 5_000_000, '2026-12-08'],
    ]);
    expect(items[0]?.categoryId).toBe(cat('Transport'));
    expect(items[2]?.categoryId).toBe(cat('Oylik'));

    await http().post('/api/transactions/quick').set(auth).send({ text: 'salom', accountId: cash.id, today: '2026-12-09' }).expect(400);
  });

  it('paginates with a cursor and filters', async () => {
    for (let i = 1; i <= 5; i++) {
      await http()
        .post('/api/transactions')
        .set(auth)
        .send({ kind: 'expense', amount: i * 1000, accountId: cash.id, note: `n${i}`, date: `2026-12-0${i}` });
    }
    const p1 = (await http().get('/api/transactions?limit=2').set(auth).expect(200)).body as Page<TransactionDto>;
    expect(p1.items.map((t) => t.note)).toEqual(['n5', 'n4']);
    const p2 = (await http().get(`/api/transactions?limit=2&cursor=${p1.nextCursor}`).set(auth)).body as Page<TransactionDto>;
    expect(p2.items.map((t) => t.note)).toEqual(['n3', 'n2']);
    const ranged = (await http().get('/api/transactions?from=2026-12-02&to=2026-12-03').set(auth)).body as Page<TransactionDto>;
    expect(ranged.items).toHaveLength(2);
    expect(ranged.nextCursor).toBeNull();
  });

  it('exports CSV with formula-injection protection', async () => {
    await http()
      .post('/api/transactions')
      .set(auth)
      .send({ kind: 'expense', amount: 1000, accountId: cash.id, note: '=HYPERLINK("x")', date: '2026-12-01' });
    const res = await http().get('/api/transactions/export.csv').set(auth).expect(200);
    expect(res.headers['content-type']).toContain('text/csv');
    expect(res.text).toContain(`"'=HYPERLINK(""x"")"`);
  });

  it('tracks budget spending and builds a summary', async () => {
    const food = cat('Oziq-ovqat');
    await http().put('/api/budgets').set(auth).send({ categoryId: food, month: '2026-12', limit: 1_000_000 }).expect(200);
    await http()
      .post('/api/transactions/quick')
      .set(auth)
      .send({ text: '250000 bozor', accountId: cash.id, today: '2026-12-09' })
      .expect(201);
    await http()
      .post('/api/transactions')
      .set(auth)
      .send({ kind: 'income', amount: 2_000_000, accountId: cash.id, date: '2026-12-05' });

    const budgets = (await http().get('/api/budgets?month=2026-12').set(auth).expect(200)).body as BudgetDto[];
    expect(budgets).toMatchObject([{ categoryId: food, limit: 1_000_000, spent: 250_000, currency: 'UZS' }]);

    const s = (await http().get('/api/analytics/summary?from=2026-12-01&to=2026-12-31').set(auth).expect(200))
      .body as SummaryDto;
    expect(s).toMatchObject({ income: 2_000_000, expense: 250_000, net: 1_750_000 });
    expect(s.daily).toHaveLength(31);
    expect(s.daily.find((d) => d.date === '2026-12-09')).toEqual({ date: '2026-12-09', income: 0, expense: 250_000 });
    expect(s.byCategory).toEqual([{ categoryId: food, total: 250_000 }]);
  });
});
