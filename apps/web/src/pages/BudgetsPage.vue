<script setup lang="ts">
import type { BudgetDto } from '@hamyon/shared';
import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { Plus } from 'lucide-vue-next';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { budgetsApi } from '@/api';
import MonthSwitcher from '@/components/MonthSwitcher.vue';
import AppModal from '@/components/ui/AppModal.vue';
import EmptyState from '@/components/ui/EmptyState.vue';
import ErrorState from '@/components/ui/ErrorState.vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import SkeletonList from '@/components/ui/SkeletonList.vue';
import { keys, useBudgets, useCategories, useCategoryMap } from '@/composables/queries';
import { useMoney } from '@/composables/useMoney';
import { monthKey } from '@/lib/dates';
import { useAuthStore } from '@/stores/auth';

const { t } = useI18n();
const qc = useQueryClient();
const money = useMoney();
const auth = useAuthStore();
const month = ref(monthKey());
const budgets = useBudgets(month);
const { data: categories } = useCategories();
const categoryMap = useCategoryMap();
const currency = computed(() => auth.user?.currency ?? 'UZS');

const expenseCategories = computed(() => (categories.value ?? []).filter((c) => c.kind === 'expense'));
const percent = (b: BudgetDto): number => (b.limit > 0 ? Math.round((b.spent / b.limit) * 100) : 0);
const barColor = (p: number): string => (p >= 100 ? 'bg-red-500' : p >= 80 ? 'bg-amber-500' : 'bg-brand-500');

const open = ref(false);
const form = ref({ categoryId: '', limit: 0 });
function openForm(b: BudgetDto | null = null): void {
  form.value = { categoryId: b?.categoryId ?? expenseCategories.value[0]?.id ?? '', limit: b?.limit ?? 0 };
  open.value = true;
}

const refresh = async (): Promise<void> => {
  open.value = false;
  await qc.invalidateQueries({ queryKey: keys.budgets });
};
const save = useMutation({
  mutationFn: () => budgetsApi.upsert({ ...form.value, limit: Number(form.value.limit), month: month.value }),
  onSuccess: refresh,
});
const remove = useMutation({ mutationFn: (id: string) => budgetsApi.remove(id), onSuccess: refresh });

function onDelete(): void {
  const b = budgets.data.value?.find((x) => x.categoryId === form.value.categoryId);
  if (b && confirm(t('common.confirmDelete'))) remove.mutate(b.id);
}
</script>

<template>
  <div>
    <PageHeader :title="$t('budgets.title')">
      <MonthSwitcher v-model="month" />
      <button type="button" class="btn-primary" @click="openForm()"><Plus class="size-4" /> {{ $t('budgets.setLimit') }}</button>
    </PageHeader>

    <SkeletonList v-if="budgets.isPending.value" />
    <ErrorState v-else-if="budgets.isError.value" @retry="budgets.refetch()" />
    <div v-else-if="!budgets.data.value?.length" class="card">
      <EmptyState :text="$t('budgets.hint')">
        <button type="button" class="btn-primary mt-2" @click="openForm()">{{ $t('budgets.setLimit') }}</button>
      </EmptyState>
    </div>
    <div v-else class="grid gap-4 md:grid-cols-2">
      <button v-for="b in budgets.data.value" :key="b.id" type="button" class="card text-left transition hover:shadow-md" @click="openForm(b)">
        <div class="mb-3 flex items-center justify-between gap-3">
          <span class="flex min-w-0 items-center gap-2 font-medium">
            <span class="size-3 shrink-0 rounded-full" :style="{ backgroundColor: categoryMap.get(b.categoryId)?.color }" />
            <span class="truncate">{{ categoryMap.get(b.categoryId)?.name }}</span>
          </span>
          <span class="text-sm font-semibold tabular-nums" :class="{ 'text-expense': percent(b) >= 100 }">{{ percent(b) }}%</span>
        </div>
        <div
          class="h-2.5 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          :aria-valuenow="percent(b)"
          aria-valuemin="0"
          aria-valuemax="100"
        >
          <div class="h-full rounded-full transition-all" :class="barColor(percent(b))" :style="{ width: `${Math.min(percent(b), 100)}%` }" />
        </div>
        <div class="mt-3 flex justify-between text-xs text-fg-muted tabular-nums">
          <span>{{ $t('budgets.spent') }}: {{ money(b.spent, b.currency) }}</span>
          <span v-if="b.spent <= b.limit">{{ $t('budgets.left') }}: {{ money(b.limit - b.spent, b.currency) }}</span>
          <span v-else class="text-expense">{{ $t('budgets.over') }}: {{ money(b.spent - b.limit, b.currency) }}</span>
        </div>
      </button>
    </div>

    <AppModal v-model="open" :title="$t('budgets.setLimit')">
      <form class="space-y-4" @submit.prevent="form.categoryId && form.limit > 0 && save.mutate()">
        <div>
          <label class="label" for="b-cat">{{ $t('tx.category') }}</label>
          <select id="b-cat" v-model="form.categoryId" class="input">
            <option v-for="c in expenseCategories" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
        </div>
        <div>
          <label class="label" for="b-limit">{{ $t('budgets.limit') }} ({{ currency }})</label>
          <input id="b-limit" v-model.number="form.limit" class="input" type="number" min="1" step="0.01" inputmode="decimal" required />
        </div>
        <div class="flex justify-between gap-2 pt-2">
          <button
            v-if="budgets.data.value?.some((b) => b.categoryId === form.categoryId)"
            type="button"
            class="btn-ghost text-expense"
            @click="onDelete"
          >
            {{ $t('common.delete') }}
          </button>
          <span v-else />
          <button type="submit" class="btn-primary" :disabled="save.isPending.value">{{ $t('common.save') }}</button>
        </div>
      </form>
    </AppModal>
  </div>
</template>
