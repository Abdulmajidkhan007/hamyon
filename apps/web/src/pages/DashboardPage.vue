<script setup lang="ts">
import type { TransactionDto } from '@hamyon/shared';
import { Plus } from 'lucide-vue-next';
import { computed, ref } from 'vue';
import CategoryBreakdown from '@/components/CategoryBreakdown.vue';
import QuickEntry from '@/components/QuickEntry.vue';
import TransactionForm from '@/components/TransactionForm.vue';
import TransactionList from '@/components/TransactionList.vue';
import EmptyState from '@/components/ui/EmptyState.vue';
import ErrorState from '@/components/ui/ErrorState.vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import SkeletonList from '@/components/ui/SkeletonList.vue';
import StatCard from '@/components/ui/StatCard.vue';
import { useAccounts, useSummary, useTransactions } from '@/composables/queries';
import { useMoney } from '@/composables/useMoney';
import { monthBounds, monthKey } from '@/lib/dates';
import { useAuthStore } from '@/stores/auth';

const auth = useAuthStore();
const money = useMoney();
const currency = computed(() => auth.user?.currency ?? 'UZS');

const { data: accounts } = useAccounts();
const summary = useSummary(() => monthBounds(monthKey()));
const recent = useTransactions({}, 8);

const recentItems = computed(() => recent.data.value?.pages[0]?.items ?? []);
const totalBalance = computed(() =>
  (accounts.value ?? []).filter((a) => !a.archived && a.currency === currency.value).reduce((s, a) => s + a.balance, 0),
);
const hasOtherCurrencies = computed(() => (accounts.value ?? []).some((a) => !a.archived && a.currency !== currency.value));

const formOpen = ref(false);
const editing = ref<TransactionDto | null>(null);
function openForm(tx: TransactionDto | null = null): void {
  editing.value = tx;
  formOpen.value = true;
}
</script>

<template>
  <div>
    <PageHeader :title="`👋 ${auth.user?.name ?? ''}`">
      <button type="button" class="btn-primary" @click="openForm()"><Plus class="size-4" /> {{ $t('tx.new') }}</button>
    </PageHeader>

    <div class="grid gap-3 sm:grid-cols-3 sm:gap-4">
      <StatCard :label="$t('dashboard.totalBalance')" :value="money(totalBalance, currency)">
        <p v-if="hasOtherCurrencies" class="mt-1 text-xs text-fg-muted">{{ $t('dashboard.otherCurrencies') }}</p>
      </StatCard>
      <StatCard :label="$t('dashboard.monthIncome')" :value="money(summary.data.value?.income ?? 0, currency)" tone="income" />
      <StatCard :label="$t('dashboard.monthExpense')" :value="money(summary.data.value?.expense ?? 0, currency)" tone="expense" />
    </div>

    <QuickEntry class="mt-4" />

    <div class="mt-4 grid gap-4 lg:grid-cols-5">
      <section class="card lg:col-span-3">
        <div class="mb-3 flex items-center justify-between">
          <h2 class="font-semibold">{{ $t('dashboard.recent') }}</h2>
          <RouterLink :to="{ name: 'transactions' }" class="text-sm font-medium text-brand-600 hover:underline">
            {{ $t('common.all') }}
          </RouterLink>
        </div>
        <SkeletonList v-if="recent.isPending.value" />
        <ErrorState v-else-if="recent.isError.value" @retry="recent.refetch()" />
        <EmptyState v-else-if="recentItems.length === 0" />
        <TransactionList v-else :items="recentItems" @select="openForm" />
      </section>

      <section class="card lg:col-span-2">
        <h2 class="mb-4 font-semibold">{{ $t('dashboard.topCategories') }}</h2>
        <SkeletonList v-if="summary.isPending.value" :rows="3" />
        <CategoryBreakdown v-else :items="summary.data.value?.byCategory ?? []" :currency="currency" :limit="5" class="!grid-cols-1" />
      </section>
    </div>

    <TransactionForm v-model="formOpen" :editing="editing" />
  </div>
</template>
