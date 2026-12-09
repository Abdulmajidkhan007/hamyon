import type { Currency } from './money.js';
import type { AccountType, TransactionKind } from './schemas.js';

/** API javob shakllari — veb va API bir xil turga tayanadi. */
export interface UserDto {
  id: string;
  email: string;
  name: string;
  currency: Currency;
  createdAt: string;
}

export interface AuthTokensDto {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface AuthResponseDto extends AuthTokensDto {
  user: UserDto;
}

export interface AccountDto {
  id: string;
  name: string;
  type: AccountType;
  currency: Currency;
  color: string;
  initialBalance: number;
  balance: number;
  archived: boolean;
}

export interface CategoryDto {
  id: string;
  name: string;
  kind: 'income' | 'expense';
  color: string;
  icon: string;
}

export interface TransactionDto {
  id: string;
  kind: TransactionKind;
  amount: number;
  currency: Currency;
  accountId: string;
  toAccountId: string | null;
  categoryId: string | null;
  note: string;
  date: string;
  createdAt: string;
}

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

export interface BudgetDto {
  id: string;
  categoryId: string;
  month: string;
  limit: number;
  spent: number;
  currency: Currency;
}

export interface CategoryTotalDto {
  categoryId: string | null;
  total: number;
}

export interface SummaryDto {
  currency: Currency;
  income: number;
  expense: number;
  net: number;
  byCategory: CategoryTotalDto[];
  daily: { date: string; income: number; expense: number }[];
}

export interface ApiErrorDto {
  code: string;
  message: string;
  fieldErrors?: Record<string, string[]>;
}
