<script setup lang="ts">
import { Inbox } from 'lucide-vue-next';

defineProps<{ text?: string }>();
</script>

<template>
  <div class="flex flex-col items-center gap-2 py-10 text-center text-fg-muted">
    <Inbox class="size-10 opacity-60" />
    <p class="text-sm">{{ text ?? $t('common.empty') }}</p>
    <slot />
  </div>
</template>
