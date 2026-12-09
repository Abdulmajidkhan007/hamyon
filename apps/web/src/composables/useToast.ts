import { ref } from 'vue';

export interface Toast {
  id: number;
  text: string;
  tone: 'success' | 'error';
}

const toasts = ref<Toast[]>([]);
let nextId = 0;

/** Ilova bo'yicha bitta xabarlar navbati (pastki burchakda chiqadi). */
export function useToast() {
  function push(text: string, tone: Toast['tone'] = 'success'): void {
    const id = ++nextId;
    toasts.value.push({ id, text, tone });
    setTimeout(() => (toasts.value = toasts.value.filter((t) => t.id !== id)), 3500);
  }
  return { toasts, success: (t: string) => push(t), error: (t: string) => push(t, 'error') };
}
