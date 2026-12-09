import { z } from 'zod';
import { CURRENCIES } from './money.js';

const trimmed = (max: number) => z.string().trim().min(1).max(max);
const id = z.uuid();
const amount = z.number().positive().max(1e13).multipleOf(0.01);
const isoDate = z.iso.date();
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'YYYY-MM');
const hexColor = z.string().regex(/^#[0-9a-f]{6}$/i);

export const currencySchema = z.enum(CURRENCIES);
export const transactionKindSchema = z.enum(['income', 'expense', 'transfer']);
export type TransactionKind = z.infer<typeof transactionKindSchema>;
export const accountTypeSchema = z.enum(['cash', 'card', 'bank', 'savings']);
export type AccountType = z.infer<typeof accountTypeSchema>;

// --- auth ---
export const passwordSchema = z.string().min(8).max(128);
export const registerSchema = z.object({
  name: trimmed(60),
  email: z.email().max(254).transform((e) => e.toLowerCase()),
  password: passwordSchema,
  currency: currencySchema.default('UZS'),
});
export type RegisterInput = z.input<typeof registerSchema>;
export type RegisterData = z.output<typeof registerSchema>;
export const loginSchema = z.object({
  email: z.email().transform((e) => e.toLowerCase()),
  password: z.string().min(1).max(128),
});
export type LoginInput = z.infer<typeof loginSchema>;
export const refreshSchema = z.object({ refreshToken: z.string().min(20).max(200) });
export const updateProfileSchema = z
  .object({ name: trimmed(60), currency: currencySchema })
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'empty');
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1).max(128), newPassword: passwordSchema });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

// --- accounts (hamyonlar) ---
export const createAccountSchema = z.object({
  name: trimmed(40),
  type: accountTypeSchema,
  currency: currencySchema,
  initialBalance: z.number().min(-1e13).max(1e13).multipleOf(0.01).default(0),
  color: hexColor.default('#10b981'),
});
export type CreateAccountInput = z.input<typeof createAccountSchema>;
export type CreateAccountData = z.output<typeof createAccountSchema>;
export const updateAccountSchema = z
  .object({ name: trimmed(40), type: accountTypeSchema, color: hexColor, archived: z.boolean() })
  .partial();
export type UpdateAccountInput = z.infer<typeof updateAccountSchema>;

// --- categories ---
export const createCategorySchema = z.object({
  name: trimmed(40),
  kind: z.enum(['income', 'expense']),
  color: hexColor,
  icon: z.string().trim().min(1).max(40).default('tag'),
});
export type CreateCategoryInput = z.input<typeof createCategorySchema>;
export type CreateCategoryData = z.output<typeof createCategorySchema>;
export const updateCategorySchema = createCategorySchema.omit({ kind: true }).partial();
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;

// --- transactions ---
const txBase = {
  amount,
  accountId: id,
  note: z.string().trim().max(200).default(''),
  date: isoDate,
};
export const createTransactionSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('income'), categoryId: id.nullable().default(null), ...txBase }),
  z.object({ kind: z.literal('expense'), categoryId: id.nullable().default(null), ...txBase }),
  z.object({ kind: z.literal('transfer'), toAccountId: id, ...txBase }),
]);
export type CreateTransactionInput = z.input<typeof createTransactionSchema>;
export type CreateTransactionData = z.output<typeof createTransactionSchema>;
export const updateTransactionSchema = z
  .object({ amount, categoryId: id.nullable(), note: z.string().trim().max(200), date: isoDate })
  .partial();
export type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>;

export const listTransactionsQuerySchema = z.object({
  from: isoDate.optional(),
  to: isoDate.optional(),
  kind: transactionKindSchema.optional(),
  accountId: id.optional(),
  categoryId: id.optional(),
  q: z.string().trim().max(100).optional(),
  cursor: id.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});
export type ListTransactionsQuery = z.infer<typeof listTransactionsQuerySchema>;

export const quickEntrySchema = z.object({
  text: z.string().trim().min(1).max(1000),
  accountId: id,
  /** Mijoz vaqt mintaqasidagi bugungi sana — "kecha" shunga nisbatan hisoblanadi. */
  today: isoDate,
});
export type QuickEntryInput = z.infer<typeof quickEntrySchema>;

// --- budgets ---
export const upsertBudgetSchema = z.object({ categoryId: id, month, limit: amount });
export type UpsertBudgetInput = z.infer<typeof upsertBudgetSchema>;
export const monthQuerySchema = z.object({ month });
export const summaryQuerySchema = z.object({ from: isoDate, to: isoDate });
