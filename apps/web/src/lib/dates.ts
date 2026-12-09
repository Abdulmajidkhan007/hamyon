const pad = (n: number): string => String(n).padStart(2, '0');

/** Foydalanuvchi vaqt mintaqasidagi kalendar kuni, "YYYY-MM-DD". */
export const toIsoDate = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayIso = (): string => toIsoDate(new Date());
export const monthKey = (d: Date = new Date()): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;

export function monthBounds(month: string): { from: string; to: string } {
  const [y, m] = month.split('-').map(Number) as [number, number];
  return { from: `${month}-01`, to: toIsoDate(new Date(y, m, 0)) };
}

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number) as [number, number];
  return monthKey(new Date(y, m - 1 + delta, 1));
}

/** "2026-12-09" → Date (mahalliy yarim tun) — Intl formatlash uchun. */
export const parseIso = (iso: string): Date => {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d);
};
