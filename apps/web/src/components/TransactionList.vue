<script setup lang="ts">
import type { TransactionDto } from '@hamyon/shared';
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { dayLabel } from '@/lib/format';
import { usePreferencesStore } from '@/stores/preferences';
import TransactionItem from './TransactionItem.vue';

const props = defineProps<{ items: TransactionDto[] }>();
defineEmits<{ select: [TransactionDto] }>();

const { locale } = storeToRefs(usePreferencesStore());

/** Kun bo'yicha guruhlash — ro'yxat API'dan sana bo'yicha tartiblangan keladi. */
const groups = computed(() => {
  const out: { date: string; label: string; items: TransactionDto[] }[] = [];
  for (const tx of props.items) {
    const last = out.at(-1);
    if (last?.date === tx.date) last.items.push(tx);
    else out.push({ date: tx.date, label: dayLabel(tx.date, locale.value), items: [tx] });
  }
  return out;
});
</script>

<template>
  <div class="space-y-4">
    <section v-for="g in groups" :key="g.date">
      <h3 class="mb-1 px-2 text-xs font-semibold tracking-wide text-fg-muted uppercase">{{ g.label }}</h3>
      <TransactionItem v-for="tx in g.items" :key="tx.id" :tx="tx" @select="$emit('select', $event)" />
    </section>
  </div>
</template>
