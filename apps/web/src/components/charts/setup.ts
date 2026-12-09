import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';

// Faqat kerakli qismlar ro'yxatdan o'tadi — bundle kichik bo'lsin.
Chart.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

/** Grafik ranglari CSS tokenlardan: qorong'i/yorug' mavzu almashganda qayta o'qiladi. */
export function chartColors(): { fg: string; muted: string; grid: string; income: string; expense: string } {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string): string => css.getPropertyValue(name).trim();
  return { fg: v('--fg'), muted: v('--fg-muted'), grid: v('--border'), income: v('--income'), expense: v('--expense') };
}
