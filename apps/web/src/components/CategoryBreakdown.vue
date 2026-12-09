<script setup lang="ts">
import type { Currency, SummaryDto } from '@hamyon/shared';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import CategoryDonut from '@/components/charts/CategoryDonut.vue';
import EmptyState from '@/components/ui/EmptyState.vue';
import { useCategoryMap } from '@/composables/queries';
import { useMoney } from '@/composables/useMoney';

const props = withDefaults(defineProps<{ items: SummaryDto['byCategory']; currency: Currency; limit?: number }>(), {
  limit: 6,
});
const { t } = useI18n();
const money = useMoney();
const categories = useCategoryMap();

const total = computed(() => props.items.reduce((s, i) => s + i.total, 0));
const slices = computed(() =>
  props.items.slice(0, props.limit).map((i) => {
    const c = i.categoryId ? categories.value.get(i.categoryId) : undefined;
    return { label: c?.name ?? t('analytics.uncategorized'), value: i.total, color: c?.color ?? '#94a3b8' };
  }),
);
</script>

<template>
  <EmptyState v-if="items.length === 0" />
  <div v-else class="grid items-center gap-6 sm:grid-cols-[12rem_1fr]">
    <CategoryDonut :slices="slices" />
    <ul class="space-y-2.5">
      <li v-for="s in slices" :key="s.label" class="flex items-center gap-3 text-sm">
        <span class="size-3 shrink-0 rounded-full" :style="{ backgroundColor: s.color }" />
        <span class="min-w-0 flex-1 truncate">{{ s.label }}</span>
        <span class="text-fg-muted tabular-nums">{{ Math.round((s.value / total) * 100) }}%</span>
        <span class="w-32 text-right font-medium tabular-nums">{{ money(s.value, currency) }}</span>
      </li>
    </ul>
  </div>
</template>
