import type { AppLocale } from './money';
import { parseIso } from './dates';

// Ko'p brauzerlarda (Chromium'ning cheklangan ICU yig'masi) "uz" Intl ma'lumoti yo'q
// va "M12 8, TUE" chiqadi — o'zbekcha nomlarni o'zimiz beramiz.
const UZ_MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const UZ_MONTHS_SHORT = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'];
const UZ_WEEKDAYS = ['Yak', 'Dush', 'Sesh', 'Chor', 'Pay', 'Jum', 'Shan'];

const month = (d: Date): number => d.getMonth();

/** "Sesh, 8-dekabr" / "вт, 8 декабря" */
export function dayLabel(iso: string, locale: AppLocale): string {
  const d = parseIso(iso);
  if (locale === 'uz') return `${UZ_WEEKDAYS[d.getDay()]}, ${d.getDate()}-${UZ_MONTHS[month(d)]}`;
  return new Intl.DateTimeFormat('ru-RU', { weekday: 'short', day: 'numeric', month: 'long' }).format(d);
}

/** "dekabr 2026" / "декабрь 2026 г." */
export function monthLabel(monthKey: string, locale: AppLocale): string {
  const d = parseIso(`${monthKey}-01`);
  if (locale === 'uz') return `${UZ_MONTHS[month(d)]} ${d.getFullYear()}`;
  return new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' }).format(d);
}

/** Grafik o'qi uchun: "8 dek" yoki oy bo'yicha "dek". */
export function axisLabel(key: string, locale: AppLocale): string {
  const monthly = key.length === 7;
  const d = parseIso(monthly ? `${key}-01` : key);
  if (locale === 'uz') return monthly ? UZ_MONTHS_SHORT[month(d)]! : `${d.getDate()} ${UZ_MONTHS_SHORT[month(d)]}`;
  return new Intl.DateTimeFormat('ru-RU', monthly ? { month: 'short' } : { day: 'numeric', month: 'short' }).format(d);
}
