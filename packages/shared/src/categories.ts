import type { TransactionKind } from './schemas.js';

export interface DefaultCategory {
  name: string;
  kind: Exclude<TransactionKind, 'transfer'>;
  color: string;
  icon: string;
}

/** Ro'yxatdan o'tganda har foydalanuvchiga yaratiladi. Nomlar quick-entry kalit so'zlari bilan mos. */
export const DEFAULT_CATEGORIES: readonly DefaultCategory[] = [
  { name: 'Oziq-ovqat', kind: 'expense', color: '#16a34a', icon: 'shopping-basket' },
  { name: 'Transport', kind: 'expense', color: '#0ea5e9', icon: 'car' },
  { name: 'Uy-joy', kind: 'expense', color: '#f59e0b', icon: 'home' },
  { name: 'Texnologiya', kind: 'expense', color: '#6366f1', icon: 'smartphone' },
  { name: 'Kiyim-kechak', kind: 'expense', color: '#ec4899', icon: 'shirt' },
  { name: "Sog'liq", kind: 'expense', color: '#ef4444', icon: 'heart-pulse' },
  { name: "Ta'lim", kind: 'expense', color: '#8b5cf6', icon: 'graduation-cap' },
  { name: "Ko'ngilochar", kind: 'expense', color: '#f97316', icon: 'popcorn' },
  { name: 'Sport', kind: 'expense', color: '#14b8a6', icon: 'dumbbell' },
  { name: 'Sayohat', kind: 'expense', color: '#06b6d4', icon: 'plane' },
  { name: "Sovg'a", kind: 'expense', color: '#d946ef', icon: 'gift' },
  { name: 'Boshqa', kind: 'expense', color: '#64748b', icon: 'circle-ellipsis' },
  { name: 'Oylik', kind: 'income', color: '#22c55e', icon: 'briefcase' },
  { name: 'Frilans', kind: 'income', color: '#10b981', icon: 'laptop' },
  { name: "Boshqa daromad", kind: 'income', color: '#84cc16', icon: 'coins' },
];
