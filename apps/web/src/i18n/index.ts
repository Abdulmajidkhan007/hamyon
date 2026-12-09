import { createI18n } from 'vue-i18n';
import { ru } from './ru';
import { type Messages, uz } from './uz';

export const i18n = createI18n<[Messages], 'uz' | 'ru', false>({
  legacy: false,
  locale: 'uz',
  fallbackLocale: 'uz',
  messages: { uz, ru },
});
