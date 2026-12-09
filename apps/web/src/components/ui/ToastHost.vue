<script setup lang="ts">
import { useToast } from '@/composables/useToast';

const { toasts } = useToast();
</script>

<template>
  <div class="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 lg:bottom-6" aria-live="polite">
    <TransitionGroup
      enter-from-class="translate-y-2 opacity-0"
      leave-to-class="opacity-0"
      enter-active-class="transition"
      leave-active-class="transition"
    >
      <div
        v-for="t in toasts"
        :key="t.id"
        class="pointer-events-auto rounded-xl px-4 py-2.5 text-sm font-medium text-white shadow-lg"
        :class="t.tone === 'success' ? 'bg-brand-600' : 'bg-red-600'"
        role="status"
      >
        {{ t.text }}
      </div>
    </TransitionGroup>
  </div>
</template>
