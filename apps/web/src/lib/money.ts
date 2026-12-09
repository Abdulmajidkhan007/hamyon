import { type Currency, formatMoney } from '@hamyon/shared';

// Sonlar uchun ikkala tilda ham ru-RU: guruhlash bo'shliq bilan (o'zbek odatiga mos),
// "uz-UZ" esa ko'p brauzerlarda yo'q va 1,000 ko'rinishiga tushib qoladi.
const LOCALES = { uz: 'ru-RU', ru: 'ru-RU' } as const;
export type AppLocale = keyof typeof LOCALES;

export const intlLocale = (l: AppLocale): string => LOCALES[l];
export const money = (amount: number, currency: Currency, locale: AppLocale): string =>
  formatMoney(amount, currency, intlLocale(locale));
