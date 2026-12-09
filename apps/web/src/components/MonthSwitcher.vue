<script setup lang="ts">
import { ChevronLeft, ChevronRight } from 'lucide-vue-next';
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { monthKey, shiftMonth } from '@/lib/dates';
import { monthLabel } from '@/lib/format';
import { usePreferencesStore } from '@/stores/preferences';

const month = defineModel<string>({ required: true });
const { locale } = storeToRefs(usePreferencesStore());
const label = computed(() => monthLabel(month.value, locale.value));
const isCurrent = computed(() => month.value >= monthKey());
</script>

<template>
  <div class="inline-flex items-center gap-1 rounded-xl border border-border bg-card p-1">
    <button type="button" class="btn-ghost p-1.5" aria-label="Previous month" @click="month = shiftMonth(month, -1)">
      <ChevronLeft class="size-4" />
    </button>
    <span class="min-w-32 text-center text-sm font-medium capitalize">{{ label }}</span>
    <button type="button" class="btn-ghost p-1.5" aria-label="Next month" :disabled="isCurrent" @click="month = shiftMonth(month, 1)">
      <ChevronRight class="size-4" />
    </button>
  </div>
</template>
