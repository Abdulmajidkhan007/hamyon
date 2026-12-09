<script setup lang="ts">
import type { SummaryDto } from '@hamyon/shared';
import type { ChartData, ChartOptions } from 'chart.js';
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { Bar } from 'vue-chartjs';
import { useI18n } from 'vue-i18n';
import { axisLabel } from '@/lib/format';
import { usePreferencesStore } from '@/stores/preferences';
import { chartColors } from './setup';

const props = defineProps<{ daily: SummaryDto['daily'] }>();
const { t } = useI18n();
const prefs = storeToRefs(usePreferencesStore());

/** 62 kundan uzun davr — oylar bo'yicha yig'iladi (365 ta ustun o'qib bo'lmaydi). */
const points = computed(() => {
  if (props.daily.length <= 62) return props.daily.map((d) => ({ key: d.date, ...d }));
  const months = new Map<string, { key: string; income: number; expense: number }>();
  for (const d of props.daily) {
    const key = d.date.slice(0, 7);
    const m = months.get(key) ?? { key, income: 0, expense: 0 };
    m.income += d.income;
    m.expense += d.expense;
    months.set(key, m);
  }
  return [...months.values()];
});

const data = computed<ChartData<'bar'>>(() => {
  void prefs.theme.value; // mavzu o'zgarsa ranglar qayta hisoblansin
  const c = chartColors();
  return {
    labels: points.value.map((p) => axisLabel(p.key, prefs.locale.value)),
    datasets: [
      { label: t('analytics.income'), data: points.value.map((p) => p.income), backgroundColor: c.income, borderRadius: 4 },
      { label: t('analytics.expense'), data: points.value.map((p) => p.expense), backgroundColor: c.expense, borderRadius: 4 },
    ],
  };
});

const options = computed<ChartOptions<'bar'>>(() => {
  void prefs.theme.value;
  const c = chartColors();
  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: { legend: { labels: { color: c.fg, usePointStyle: true } } },
    scales: {
      x: { ticks: { color: c.muted, maxRotation: 0, autoSkipPadding: 8 }, grid: { display: false } },
      y: {
        ticks: {
          color: c.muted,
          callback: (v) => new Intl.NumberFormat(prefs.locale.value === 'ru' ? 'ru-RU' : 'en-US', { notation: 'compact' }).format(Number(v)),
        },
        grid: { color: c.grid },
      },
    },
  };
});
</script>

<template>
  <div class="h-64 sm:h-72">
    <Bar :data="data" :options="options" />
  </div>
</template>
