import { useStorage } from '@vueuse/core';
import { defineStore } from 'pinia';
import { watchEffect } from 'vue';
import { usePreferredDark } from '@vueuse/core';
import type { AppLocale } from '@/lib/money';

export type ThemeMode = 'system' | 'light' | 'dark';

const browserLocale = (): AppLocale => (navigator.language.startsWith('ru') ? 'ru' : 'uz');

export const usePreferencesStore = defineStore('preferences', () => {
  const theme = useStorage<ThemeMode>('hamyon:theme', 'system');
  const locale = useStorage<AppLocale>('hamyon:locale', browserLocale());
  const systemDark = usePreferredDark();

  watchEffect(() => {
    const dark = theme.value === 'dark' || (theme.value === 'system' && systemDark.value);
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.lang = locale.value;
  });

  return { theme, locale };
});
