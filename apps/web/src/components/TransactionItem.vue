<script setup lang="ts">
import type { TransactionDto } from '@hamyon/shared';
import { ArrowLeftRight, CircleHelp } from 'lucide-vue-next';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAccountMap, useCategoryMap } from '@/composables/queries';
import { useMoney } from '@/composables/useMoney';

const props = defineProps<{ tx: TransactionDto }>();
defineEmits<{ select: [TransactionDto] }>();

const { t } = useI18n();
const money = useMoney();
const categories = useCategoryMap();
const accounts = useAccountMap();

const category = computed(() => (props.tx.categoryId ? categories.value.get(props.tx.categoryId) : undefined));
const title = computed(() => {
  if (props.tx.kind === 'transfer') {
    const from = accounts.value.get(props.tx.accountId)?.name ?? '';
    const to = props.tx.toAccountId ? (accounts.value.get(props.tx.toAccountId)?.name ?? '') : '';
    return `${from} → ${to}`;
  }
  return category.value?.name ?? t('tx.noCategory');
});
const sign = computed(() => ({ income: '+', expense: '−', transfer: '' })[props.tx.kind]);
</script>

<template>
  <button
    type="button"
    class="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition hover:bg-muted"
    @click="$emit('select', tx)"
  >
    <span
      class="flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
      :style="{ backgroundColor: tx.kind === 'transfer' ? '#64748b' : (category?.color ?? '#94a3b8') }"
      aria-hidden="true"
    >
      <ArrowLeftRight v-if="tx.kind === 'transfer'" class="size-5" />
      <template v-else-if="category">{{ category.name.charAt(0) }}</template>
      <CircleHelp v-else class="size-5" />
    </span>
    <span class="min-w-0 flex-1">
      <span class="block truncate text-sm font-medium">{{ title }}</span>
      <span class="block truncate text-xs text-fg-muted">{{ tx.note || accounts.get(tx.accountId)?.name }}</span>
    </span>
    <span
      class="shrink-0 text-sm font-semibold tabular-nums"
      :class="{ 'text-income': tx.kind === 'income', 'text-expense': tx.kind === 'expense' }"
    >
      {{ sign }}{{ money(tx.amount, tx.currency) }}
    </span>
  </button>
</template>
