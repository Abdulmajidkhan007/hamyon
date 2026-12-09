import { Injectable } from '@nestjs/common';
import { type AccountDto, type CreateAccountData, type UpdateAccountInput } from '@hamyon/shared';
import { conflict, notFound } from '../../common/app-error.js';
import { toNumber } from '../../common/convert.js';
import { type Account, Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class AccountsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string): Promise<AccountDto[]> {
    const accounts = await this.prisma.account.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } });
    const balances = await this.balances(userId);
    return accounts.map((a) => this.toDto(a, balances.get(a.id) ?? 0));
  }

  async get(userId: string, id: string): Promise<Account> {
    const account = await this.prisma.account.findFirst({ where: { id, userId } });
    if (!account) throw notFound('account_not_found', 'Account not found');
    return account;
  }

  async create(userId: string, input: CreateAccountData): Promise<AccountDto> {
    const account = await this.unique(() => this.prisma.account.create({ data: { ...input, userId } }));
    return this.toDto(account, 0);
  }

  async update(userId: string, id: string, input: UpdateAccountInput): Promise<AccountDto> {
    await this.get(userId, id);
    const account = await this.unique(() => this.prisma.account.update({ where: { id }, data: input }));
    return this.toDto(account, (await this.balances(userId)).get(id) ?? 0);
  }

  /** Hamyon bilan uning tranzaksiyalari ham o'chadi (cascade). Arxivlash — xavfsizroq yo'l. */
  async remove(userId: string, id: string): Promise<void> {
    await this.get(userId, id);
    await this.prisma.account.delete({ where: { id } });
  }

  /** Har hamyon bo'yicha tranzaksiyalar qoldig'i: daromad − xarajat − chiqqan o'tkazma + kirgan o'tkazma. */
  private async balances(userId: string): Promise<Map<string, number>> {
    const [bySource, byTarget] = await Promise.all([
      this.prisma.transaction.groupBy({ by: ['accountId', 'kind'], where: { userId }, _sum: { amount: true } }),
      this.prisma.transaction.groupBy({
        by: ['toAccountId'],
        where: { userId, kind: 'transfer' },
        _sum: { amount: true },
      }),
    ]);
    const map = new Map<string, number>();
    const add = (id: string, v: number): void => void map.set(id, (map.get(id) ?? 0) + v);
    for (const row of bySource) {
      const sum = row._sum.amount ? toNumber(row._sum.amount) : 0;
      add(row.accountId, row.kind === 'income' ? sum : -sum);
    }
    for (const row of byTarget) {
      if (row.toAccountId && row._sum.amount) add(row.toAccountId, toNumber(row._sum.amount));
    }
    return map;
  }

  private toDto(a: Account, movement: number): AccountDto {
    const initialBalance = toNumber(a.initialBalance);
    return {
      id: a.id,
      name: a.name,
      type: a.type,
      currency: a.currency,
      color: a.color,
      initialBalance,
      balance: Math.round((initialBalance + movement) * 100) / 100,
      archived: a.archived,
    };
  }

  private async unique<T>(op: () => Promise<T>): Promise<T> {
    try {
      return await op();
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw conflict('account_name_taken', 'An account with this name already exists');
      }
      throw e;
    }
  }
}
