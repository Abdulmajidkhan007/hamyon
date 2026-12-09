<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CategoryBreakdown from '@/components/CategoryBreakdown.vue';
import DailyChart from '@/components/charts/DailyChart.vue';
import ErrorState from '@/components/ui/ErrorState.vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import SegmentedControl from '@/components/ui/SegmentedControl.vue';
import SkeletonList from '@/components/ui/SkeletonList.vue';
import StatCard from '@/components/ui/StatCard.vue';
import { useSummary } from '@/composables/queries';
import { useMoney } from '@/composables/useMoney';
import { monthBounds, monthKey, shiftMonth, todayIso } from '@/lib/dates';

type Period = 'thisMonth' | 'lastMonth' | 'last3' | 'last12';

const { t } = useI18n();
const money = useMoney();
const period = ref<Period>('thisMonth');
const periodOptions = computed(() =>
  (['thisMonth', 'lastMonth', 'last3', 'last12'] as const).map((p) => ({ value: p, label: t(`analytics.${p}`) })),
);

const RANGES: Record<Period, () => { from: string; to: string }> = {
  thisMonth: () => monthBounds(monthKey()),
  lastMonth: () => monthBounds(shiftMonth(monthKey(), -1)),
  last3: () => ({ from: monthBounds(shiftMonth(monthKey(), -2)).from, to: todayIso() }),
  last12: () => ({ from: monthBounds(shiftMonth(monthKey(), -11)).from, to: todayIso() }),
};
const range = computed(() => RANGES[period.value]());

const summary = useSummary(range);
</script>

<template>
  <div>
    <PageHeader :title="$t('nav.analytics')">
      <SegmentedControl v-model="period" :options="periodOptions" :label="$t('analytics.period')" class="max-w-full overflow-x-auto" />
    </PageHeader>

    <SkeletonList v-if="summary.isPending.value" :rows="5" />
    <ErrorState v-else-if="summary.isError.value" @retry="summary.refetch()" />
    <template v-else-if="summary.data.value">
      <div class="grid gap-3 sm:grid-cols-3 sm:gap-4">
        <StatCard :label="$t('analytics.income')" :value="money(summary.data.value.income, summary.data.value.currency)" tone="income" />
        <StatCard :label="$t('analytics.expense')" :value="money(summary.data.value.expense, summary.data.value.currency)" tone="expense" />
        <StatCard
          :label="$t('analytics.net')"
          :value="money(summary.data.value.net, summary.data.value.currency)"
          :tone="summary.data.value.net >= 0 ? 'income' : 'expense'"
        />
      </div>

      <section class="card mt-4">
        <h2 class="mb-4 font-semibold">{{ $t('analytics.daily') }}</h2>
        <DailyChart :daily="summary.data.value.daily" />
      </section>

      <section class="card mt-4">
        <h2 class="mb-4 font-semibold">{{ $t('analytics.byCategory') }}</h2>
        <CategoryBreakdown :items="summary.data.value.byCategory" :currency="summary.data.value.currency" :limit="12" />
      </section>
    </template>
  </div>
</template>
