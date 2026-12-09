export const CURRENCIES = ['UZS', 'USD', 'EUR', 'RUB'] as const;
export type Currency = (typeof CURRENCIES)[number];

export interface ExpenseParseResult {
  amount: number;
  currency: Currency;
  description: string;
  categoryHint?: string;
}

const FRACTION_DIGITS: Record<Currency, number> = { UZS: 0, USD: 2, EUR: 2, RUB: 2 };

/** Tiyin/sent xatolarisiz yaxlitlash: 0.1 + 0.2 kabi suzuvchi nuqta qoldig'i bazaga tushmasin. */
export function roundMoney(amount: number, currency: Currency): number {
  const f = 10 ** FRACTION_DIGITS[currency];
  return Math.round(amount * f) / f;
}

export function formatMoney(amount: number, currency: Currency, locale = 'uz-UZ'): string {
  const digits = FRACTION_DIGITS[currency];
  const n = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  }).format(amount);
  return currency === 'UZS' ? `${n} so'm` : `${n} ${currency}`;
}
