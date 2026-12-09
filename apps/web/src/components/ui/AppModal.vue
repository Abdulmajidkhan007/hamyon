<script setup lang="ts">
import { X } from 'lucide-vue-next';
import { useTemplateRef, watch } from 'vue';

const open = defineModel<boolean>({ required: true });
defineProps<{ title: string }>();

const dialog = useTemplateRef<HTMLDialogElement>('dialog');

// Native <dialog>: fokus tuzog'i, Esc va fon — brauzerning o'zida (a11y bepul).
watch([open, dialog], ([isOpen, el]) => {
  if (!el) return;
  if (isOpen && !el.open) el.showModal();
  if (!isOpen && el.open) el.close();
});
</script>

<template>
  <dialog
    ref="dialog"
    class="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-border bg-card p-0 text-fg shadow-xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
    @close="open = false"
    @click.self="open = false"
  >
    <div v-if="open" class="p-5">
      <div class="mb-4 flex items-center justify-between gap-4">
        <h2 class="text-lg font-semibold">{{ title }}</h2>
        <button type="button" class="btn-ghost -mr-2 p-2" :aria-label="$t('common.close')" @click="open = false">
          <X class="size-5" />
        </button>
      </div>
      <slot />
    </div>
  </dialog>
</template>
