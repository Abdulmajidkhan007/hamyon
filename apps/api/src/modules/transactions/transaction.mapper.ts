import { type TransactionDto } from '@hamyon/shared';
import { toIsoDate, toNumber } from '../../common/convert.js';
import { type Account, type Transaction } from '../../generated/prisma/client.js';

export type TransactionWithAccount = Transaction & { account: Pick<Account, 'currency'> };

export const toTransactionDto = (t: TransactionWithAccount): TransactionDto => ({
  id: t.id,
  kind: t.kind,
  amount: toNumber(t.amount),
  currency: t.account.currency,
  accountId: t.accountId,
  toAccountId: t.toAccountId,
  categoryId: t.categoryId,
  note: t.note,
  date: toIsoDate(t.date),
  createdAt: t.createdAt.toISOString(),
});

/** CSV maydoni: Excel formula-injection'dan himoya (=, +, -, @ bilan boshlansa ' qo'shiladi). */
export function csvCell(value: string | number): string {
  let s = String(value);
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
