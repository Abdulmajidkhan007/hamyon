import { Injectable } from '@nestjs/common';
import { type SummaryDto } from '@hamyon/shared';
import { badRequest } from '../../common/app-error.js';
import { fromIsoDate, toIsoDate, toNumber } from '../../common/convert.js';
import { PrismaService } from '../../prisma/prisma.service.js';

/** Bir so'rovda ko'rsatiladigan eng uzun oraliq (kunlik grafik nuqtalari soni chegarasi). */
const MAX_RANGE_DAYS = 366;

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Asosiy valyutadagi hamyonlar bo'yicha daromad/xarajat, kategoriyalar va kunlik dinamika. O'tkazmalar hisobga olinmaydi. */
  async summary(userId: string, from: string, to: string): Promise<SummaryDto> {
    const gte = fromIsoDate(from);
    const lte = fromIsoDate(to);
    const days = (lte.getTime() - gte.getTime()) / 86_400_000;
    if (days < 0 || days > MAX_RANGE_DAYS) throw badRequest('invalid_range', `Range must be 0–${MAX_RANGE_DAYS} days`);

    const { currency } = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { currency: true } });
    const where = { userId, date: { gte, lte }, account: { currency } };

    const [totals, byCategory, byDay] = await Promise.all([
      this.prisma.transaction.groupBy({ by: ['kind'], where, _sum: { amount: true } }),
      this.prisma.transaction.groupBy({ by: ['categoryId'], where: { ...where, kind: 'expense' }, _sum: { amount: true } }),
      this.prisma.transaction.groupBy({
        by: ['date', 'kind'],
        where: { ...where, kind: { in: ['income', 'expense'] } },
        _sum: { amount: true },
        orderBy: { date: 'asc' },
      }),
    ]);

    const sum = (kind: 'income' | 'expense'): number => {
      const v = totals.find((t) => t.kind === kind)?._sum.amount;
      return v ? toNumber(v) : 0;
    };
    const income = sum('income');
    const expense = sum('expense');

    const daily = new Map<string, { date: string; income: number; expense: number }>();
    for (let i = 0; i <= days; i++) {
      const date = toIsoDate(new Date(gte.getTime() + i * 86_400_000));
      daily.set(date, { date, income: 0, expense: 0 });
    }
    for (const row of byDay) {
      const point = daily.get(toIsoDate(row.date));
      if (point && row._sum.amount && row.kind !== 'transfer') point[row.kind] += toNumber(row._sum.amount);
    }

    return {
      currency,
      income,
      expense,
      net: Math.round((income - expense) * 100) / 100,
      byCategory: byCategory
        .map((c) => ({ categoryId: c.categoryId, total: c._sum.amount ? toNumber(c._sum.amount) : 0 }))
        .sort((a, b) => b.total - a.total),
      daily: [...daily.values()],
    };
  }
}
