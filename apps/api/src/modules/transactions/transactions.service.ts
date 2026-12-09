import { Injectable } from '@nestjs/common';
import {
  type CreateTransactionData,
  type ListTransactionsQuery,
  type Page,
  type QuickEntryInput,
  type TransactionDto,
  type UpdateTransactionInput,
  formatIsoDate,
  parseIsoDate,
  parseMultiEntry,
  parseQuickEntry,
  roundMoney,
} from '@hamyon/shared';
import { badRequest, notFound } from '../../common/app-error.js';
import { fromIsoDate } from '../../common/convert.js';
import { type Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AccountsService } from '../accounts/accounts.service.js';
import { CategoriesService } from '../categories/categories.service.js';
import { csvCell, toTransactionDto } from './transaction.mapper.js';


const include = { account: { select: { currency: true } } } as const;

@Injectable()
export class TransactionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accounts: AccountsService,
    private readonly categories: CategoriesService,
  ) {}

  async list(userId: string, q: ListTransactionsQuery): Promise<Page<TransactionDto>> {
    const rows = await this.prisma.transaction.findMany({
      where: this.where(userId, q),
      include,
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
      take: q.limit + 1,
      ...(q.cursor ? { cursor: { id: q.cursor }, skip: 1 } : {}),
    });
    const items = rows.slice(0, q.limit).map(toTransactionDto);
    return { items, nextCursor: rows.length > q.limit ? (items.at(-1)?.id ?? null) : null };
  }

  async create(userId: string, input: CreateTransactionData): Promise<TransactionDto> {
    const account = await this.accounts.get(userId, input.accountId);
    const amount = roundMoney(input.amount, account.currency);
    const base = { userId, accountId: account.id, amount, note: input.note, date: fromIsoDate(input.date) };

    let data: Prisma.TransactionUncheckedCreateInput;
    if (input.kind === 'transfer') {
      if (input.toAccountId === input.accountId) throw badRequest('same_account', 'Cannot transfer to the same account');
      const target = await this.accounts.get(userId, input.toAccountId);
      if (target.currency !== account.currency) {
        throw badRequest('currency_mismatch', 'Transfers between different currencies are not supported');
      }
      data = { ...base, kind: 'transfer', toAccountId: target.id };
    } else {
      const categoryId = input.categoryId ?? null;
      if (categoryId) await this.categories.assertUsable(userId, categoryId, input.kind);
      data = { ...base, kind: input.kind, categoryId };
    }
    return toTransactionDto(await this.prisma.transaction.create({ data, include }));
  }

  async update(userId: string, id: string, input: UpdateTransactionInput): Promise<TransactionDto> {
    const tx = await this.find(userId, id);
    if (input.categoryId !== undefined && input.categoryId !== null) {
      if (tx.kind === 'transfer') throw badRequest('transfer_has_no_category', 'Transfers have no category');
      await this.categories.assertUsable(userId, input.categoryId, tx.kind);
    }
    const updated = await this.prisma.transaction.update({
      where: { id },
      data: {
        ...(input.amount !== undefined ? { amount: roundMoney(input.amount, tx.account.currency) } : {}),
        ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
        ...(input.note !== undefined ? { note: input.note } : {}),
        ...(input.date !== undefined ? { date: fromIsoDate(input.date) } : {}),
      },
      include,
    });
    return toTransactionDto(updated);
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.find(userId, id);
    await this.prisma.transaction.delete({ where: { id } });
  }

  /**
   * Tezkor kiritish: "taksi 15k", "+5 mln oylik", "kecha 27000ga banan, 31000ga non".
   * Kategoriya nomi kalit so'zdan taxmin qilinadi; hammasi bitta DB tranzaksiyasida yoziladi.
   */
  async quickEntry(userId: string, input: QuickEntryInput): Promise<TransactionDto[]> {
    const today = parseIsoDate(input.today);
    if (!today) throw badRequest('invalid_date', 'Invalid date');
    const account = await this.accounts.get(userId, input.accountId);

    const multi = parseMultiEntry(input.text, today);
    const single = multi ? null : parseQuickEntry(input.text, today);
    const parsed = multi ?? (single?.ok ? { ok: true as const, entries: [single.entry] } : single);
    if (!parsed) throw badRequest('unrecognized', 'Could not find an amount in the text');
    if (!parsed.ok) throw badRequest('future_date', 'Date is in the future');

    for (const e of parsed.entries) {
      if (e.currency !== 'UZS' && e.currency !== account.currency) {
        throw badRequest('currency_mismatch', `Account currency is ${account.currency}`);
      }
    }

    const categories = await this.prisma.category.findMany({ where: { userId }, select: { id: true, name: true, kind: true } });
    const categoryId = (hint: string | undefined, kind: 'income' | 'expense'): string | null =>
      categories.find((c) => c.name === hint && c.kind === kind)?.id ?? null;

    const rows = await this.prisma.$transaction(
      parsed.entries.map((e) =>
        this.prisma.transaction.create({
          data: {
            userId,
            accountId: account.id,
            kind: e.kind,
            amount: roundMoney(e.amount, account.currency),
            categoryId: categoryId(e.categoryHint, e.kind),
            note: e.description.slice(0, 200),
            date: fromIsoDate(e.date ? formatIsoDate(e.date) : input.today),
          },
          include,
        }),
      ),
    );
    return rows.map(toTransactionDto);
  }

  async exportCsv(userId: string, q: ListTransactionsQuery): Promise<string> {
    const rows = await this.prisma.transaction.findMany({
      where: this.where(userId, q),
      include: { account: { select: { currency: true, name: true } }, category: { select: { name: true } } },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      take: 10_000,
    });
    const header = ['date', 'kind', 'amount', 'currency', 'account', 'category', 'note'];
    const lines = rows.map((t) =>
      [t.date.toISOString().slice(0, 10), t.kind, t.amount.toString(), t.account.currency, t.account.name, t.category?.name ?? '', t.note]
        .map(csvCell)
        .join(','),
    );
    // BOM: Excel UTF-8 (o'zbek/rus harflari) ni to'g'ri ochsin.
    return '﻿' + [header.join(','), ...lines].join('\r\n');
  }

  private where(userId: string, q: ListTransactionsQuery): Prisma.TransactionWhereInput {
    return {
      userId,
      ...(q.kind ? { kind: q.kind } : {}),
      ...(q.categoryId ? { categoryId: q.categoryId } : {}),
      ...(q.accountId ? { OR: [{ accountId: q.accountId }, { toAccountId: q.accountId }] } : {}),
      ...(q.q ? { note: { contains: q.q, mode: 'insensitive' as const } } : {}),
      ...(q.from || q.to
        ? { date: { ...(q.from ? { gte: fromIsoDate(q.from) } : {}), ...(q.to ? { lte: fromIsoDate(q.to) } : {}) } }
        : {}),
    };
  }

  private async find(userId: string, id: string) {
    const tx = await this.prisma.transaction.findFirst({ where: { id, userId }, include });
    if (!tx) throw notFound('transaction_not_found', 'Transaction not found');
    return tx;
  }
}
