<script setup lang="ts">
import type { ChartData, ChartOptions } from 'chart.js';
import { computed } from 'vue';
import { Doughnut } from 'vue-chartjs';
import './setup';

export interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

const props = defineProps<{ slices: DonutSlice[] }>();

const data = computed<ChartData<'doughnut'>>(() => ({
  labels: props.slices.map((s) => s.label),
  datasets: [{ data: props.slices.map((s) => s.value), backgroundColor: props.slices.map((s) => s.color), borderWidth: 0 }],
}));

const options: ChartOptions<'doughnut'> = {
  responsive: true,
  maintainAspectRatio: false,
  cutout: '68%',
  plugins: { legend: { display: false } },
};
</script>

<template>
  <div class="relative h-48">
    <Doughnut :data="data" :options="options" />
  </div>
</template>
