import type { z } from 'zod';
import { ref } from 'vue';

/** Zod sxemasi bo'yicha mijoz tomonida tekshirish (server ham xuddi shu sxemani ishlatadi). */
export function useFormErrors<S extends z.ZodType>(schema: S) {
  const errors = ref<Record<string, string>>({});
  function validate(value: unknown): z.output<S> | null {
    const r = schema.safeParse(value);
    errors.value = {};
    if (r.success) return r.data;
    for (const issue of r.error.issues) errors.value[issue.path.join('.')] ??= issue.message;
    return null;
  }
  return { errors, validate };
}
