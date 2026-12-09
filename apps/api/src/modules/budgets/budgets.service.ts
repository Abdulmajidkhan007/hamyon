import { Injectable } from '@nestjs/common';
import { type BudgetDto, type UpsertBudgetInput } from '@hamyon/shared';
import { notFound } from '../../common/app-error.js';
import { monthRange, toNumber } from '../../common/convert.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CategoriesService } from '../categories/categories.service.js';

/** Limitlar foydalanuvchining asosiy valyutasida; sarf shu valyutadagi hamyonlardan hisoblanadi. */
@Injectable()
export class BudgetsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly categories: CategoriesService,
  ) {}

  async list(userId: string, month: string): Promise<BudgetDto[]> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { currency: true } });
    const budgets = await this.prisma.budget.findMany({ where: { userId, month }, orderBy: { createdAt: 'asc' } });
    if (budgets.length === 0) return [];

    const spent = await this.prisma.transaction.groupBy({
      by: ['categoryId'],
      where: {
        userId,
        kind: 'expense',
        date: monthRange(month),
        categoryId: { in: budgets.map((b) => b.categoryId) },
        account: { currency: user.currency },
      },
      _sum: { amount: true },
    });
    const spentBy = new Map(spent.map((s) => [s.categoryId, s._sum.amount ? toNumber(s._sum.amount) : 0]));

    return budgets.map((b) => ({
      id: b.id,
      categoryId: b.categoryId,
      month: b.month,
      limit: toNumber(b.limit),
      spent: spentBy.get(b.categoryId) ?? 0,
      currency: user.currency,
    }));
  }

  async upsert(userId: string, input: UpsertBudgetInput): Promise<BudgetDto> {
    await this.categories.assertUsable(userId, input.categoryId, 'expense');
    await this.prisma.budget.upsert({
      where: { userId_categoryId_month: { userId, categoryId: input.categoryId, month: input.month } },
      create: { userId, ...input },
      update: { limit: input.limit },
    });
    const all = await this.list(userId, input.month);
    const budget = all.find((b) => b.categoryId === input.categoryId);
    if (!budget) throw notFound('budget_not_found', 'Budget not found');
    return budget;
  }

  async remove(userId: string, id: string): Promise<void> {
    const { count } = await this.prisma.budget.deleteMany({ where: { id, userId } });
    if (count === 0) throw notFound('budget_not_found', 'Budget not found');
  }
}
