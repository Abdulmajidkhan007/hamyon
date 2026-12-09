import { type Decimal } from '@prisma/client/runtime/client';

/** Postgres DECIMAL → JS number. Summalar 16 xonagacha — Number.MAX_SAFE_INTEGER dan kichik. */
export const toNumber = (d: Decimal): number => d.toNumber();

/** "2026-12-09" → o'sha kunning UTC yarim tuni (`@db.Date` ustuni uchun). */
export const fromIsoDate = (iso: string): Date => new Date(`${iso}T00:00:00.000Z`);

export const toIsoDate = (d: Date): string => d.toISOString().slice(0, 10);

/** "2026-12" → [1-dekabr, 1-yanvar) oralig'i. */
export function monthRange(month: string): { gte: Date; lt: Date } {
  const [y, m] = month.split('-').map(Number) as [number, number];
  return { gte: new Date(Date.UTC(y, m - 1, 1)), lt: new Date(Date.UTC(y, m, 1)) };
}
