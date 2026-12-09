import type {
  AccountDto,
  AuthResponseDto,
  AuthTokensDto,
  BudgetDto,
  CategoryDto,
  ChangePasswordInput,
  CreateAccountInput,
  CreateCategoryInput,
  CreateTransactionInput,
  ListTransactionsQuery,
  LoginInput,
  Page,
  QuickEntryInput,
  RegisterInput,
  SummaryDto,
  TransactionDto,
  UpdateAccountInput,
  UpdateCategoryInput,
  UpdateProfileInput,
  UpdateTransactionInput,
  UpsertBudgetInput,
  UserDto,
} from '@hamyon/shared';
import { http, httpBlob } from '@/lib/http';

export type TransactionFilters = Partial<Omit<ListTransactionsQuery, 'cursor' | 'limit'>>;

export const authApi = {
  login: (body: LoginInput) => http<AuthResponseDto>('/auth/login', { method: 'POST', body }),
  register: (body: RegisterInput) => http<AuthResponseDto>('/auth/register', { method: 'POST', body }),
  logout: (refreshToken: string) => http<void>('/auth/logout', { method: 'POST', body: { refreshToken } }),
  changePassword: (body: ChangePasswordInput) =>
    http<AuthTokensDto>('/auth/change-password', { method: 'POST', body }),
};

export const meApi = {
  get: () => http<UserDto>('/me'),
  update: (body: UpdateProfileInput) => http<UserDto>('/me', { method: 'PATCH', body }),
  remove: () => http<void>('/me', { method: 'DELETE' }),
};

export const accountsApi = {
  list: () => http<AccountDto[]>('/accounts'),
  create: (body: CreateAccountInput) => http<AccountDto>('/accounts', { method: 'POST', body }),
  update: (id: string, body: UpdateAccountInput) => http<AccountDto>(`/accounts/${id}`, { method: 'PATCH', body }),
  remove: (id: string) => http<void>(`/accounts/${id}`, { method: 'DELETE' }),
};

export const categoriesApi = {
  list: () => http<CategoryDto[]>('/categories'),
  create: (body: CreateCategoryInput) => http<CategoryDto>('/categories', { method: 'POST', body }),
  update: (id: string, body: UpdateCategoryInput) =>
    http<CategoryDto>(`/categories/${id}`, { method: 'PATCH', body }),
  remove: (id: string) => http<void>(`/categories/${id}`, { method: 'DELETE' }),
};

export const transactionsApi = {
  list: (filters: TransactionFilters, cursor?: string, limit = 30) =>
    http<Page<TransactionDto>>('/transactions', { query: { ...filters, cursor, limit } }),
  create: (body: CreateTransactionInput) => http<TransactionDto>('/transactions', { method: 'POST', body }),
  quick: (body: QuickEntryInput) => http<TransactionDto[]>('/transactions/quick', { method: 'POST', body }),
  update: (id: string, body: UpdateTransactionInput) =>
    http<TransactionDto>(`/transactions/${id}`, { method: 'PATCH', body }),
  remove: (id: string) => http<void>(`/transactions/${id}`, { method: 'DELETE' }),
  exportCsv: (filters: TransactionFilters) => httpBlob('/transactions/export.csv', filters),
};

export const budgetsApi = {
  list: (month: string) => http<BudgetDto[]>('/budgets', { query: { month } }),
  upsert: (body: UpsertBudgetInput) => http<BudgetDto>('/budgets', { method: 'PUT', body }),
  remove: (id: string) => http<void>(`/budgets/${id}`, { method: 'DELETE' }),
};

export const analyticsApi = {
  summary: (from: string, to: string) => http<SummaryDto>('/analytics/summary', { query: { from, to } }),
};
