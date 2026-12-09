import { useI18n } from 'vue-i18n';
import { ApiError } from '@/lib/http';

/**
 * Server xato kodini tarjima qiladi: avval `<scope>.<code>`, keyin `auth.<code>`.
 * Tarjima bo'lmasa — umumiy xabar (server matni foydalanuvchiga chiqmaydi).
 */
export function useErrorMessage(scope?: string) {
  const { t, te } = useI18n();
  return (e: unknown): string => {
    if (e instanceof ApiError) {
      for (const key of [scope && `${scope}.${e.code}`, `auth.${e.code}`]) if (key && te(key)) return t(key);
    }
    return t('common.error');
  };
}
