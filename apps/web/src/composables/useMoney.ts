import type { Currency } from '@hamyon/shared';
import { storeToRefs } from 'pinia';
import { money } from '@/lib/money';
import { usePreferencesStore } from '@/stores/preferences';

export function useMoney() {
  const { locale } = storeToRefs(usePreferencesStore());
  return (amount: number, currency: Currency): string => money(amount, currency, locale.value);
}
