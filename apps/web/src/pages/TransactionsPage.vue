<script setup lang="ts">
import type { TransactionDto, TransactionKind } from '@hamyon/shared';
import { refDebounced } from '@vueuse/core';
import { Download, Plus, Search } from 'lucide-vue-next';
import { computed, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import type { TransactionFilters } from '@/api';
import { transactionsApi } from '@/api';
import TransactionForm from '@/components/TransactionForm.vue';
import TransactionList from '@/components/TransactionList.vue';
import EmptyState from '@/components/ui/EmptyState.vue';
import ErrorState from '@/components/ui/ErrorState.vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import SkeletonList from '@/components/ui/SkeletonList.vue';
import { useAccounts, useCategories, useTransactions } from '@/composables/queries';
import { useToast } from '@/composables/useToast';

const { t } = useI18n();
const toast = useToast();
const { data: accounts } = useAccounts();
const { data: categories } = useCategories();

const filters = reactive({ kind: '' as TransactionKind | '', accountId: '', categoryId: '', from: '', to: '' });
const search = ref('');
const searchDebounced = refDebounced(search, 300);

const query = computed<TransactionFilters>(() => ({
  ...(filters.kind ? { kind: filters.kind } : {}),
  ...(filters.accountId ? { accountId: filters.accountId } : {}),
  ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
  ...(filters.from ? { from: filters.from } : {}),
  ...(filters.to ? { to: filters.to } : {}),
  ...(searchDebounced.value.trim() ? { q: searchDebounced.value.trim() } : {}),
}));

const list = useTransactions(query);
const items = computed(() => list.data.value?.pages.flatMap((p) => p.items) ?? []);

const formOpen = ref(false);
const editing = ref<TransactionDto | null>(null);
function openForm(tx: TransactionDto | null = null): void {
  editing.value = tx;
  formOpen.value = true;
}

const exporting = ref(false);
async function exportCsv(): Promise<void> {
  exporting.value = true;
  try {
    const blob = await transactionsApi.exportCsv(query.value);
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: 'hamyon.csv' });
    a.click();
    URL.revokeObjectURL(url);
  } catch {
    toast.error(t('common.error'));
  } finally {
    exporting.value = false;
  }
}
</script>

<template>
  <div>
    <PageHeader :title="$t('nav.transactions')">
      <button type="button" class="btn-ghost border border-border" :disabled="exporting" @click="exportCsv">
        <Download class="size-4" /> <span class="hidden sm:inline">{{ $t('tx.export') }}</span>
      </button>
      <button type="button" class="btn-primary" @click="openForm()"><Plus class="size-4" /> {{ $t('common.add') }}</button>
    </PageHeader>

    <div class="card mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
      <div class="relative sm:col-span-2">
        <Search class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fg-muted" />
        <input v-model="search" class="input pl-9" type="search" :placeholder="$t('common.search')" :aria-label="$t('common.search')" />
      </div>
      <select v-model="filters.kind" class="input" :aria-label="$t('accounts.type')">
        <option value="">{{ $t('common.all') }}</option>
        <option v-for="k in ['expense', 'income', 'transfer'] as const" :key="k" :value="k">{{ $t(`kind.${k}`) }}</option>
      </select>
      <select v-model="filters.accountId" class="input" :aria-label="$t('tx.account')">
        <option value="">{{ $t('tx.account') }}: {{ $t('common.all') }}</option>
        <option v-for="a in accounts" :key="a.id" :value="a.id">{{ a.name }}</option>
      </select>
      <select v-model="filters.categoryId" class="input" :aria-label="$t('tx.category')">
        <option value="">{{ $t('tx.category') }}: {{ $t('common.all') }}</option>
        <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
      </select>
      <div class="flex gap-2">
        <input v-model="filters.from" class="input min-w-0" type="date" :aria-label="$t('tx.from')" />
        <input v-model="filters.to" class="input min-w-0" type="date" :aria-label="$t('tx.to')" />
      </div>
    </div>

    <section class="card">
      <SkeletonList v-if="list.isPending.value" :rows="6" />
      <ErrorState v-else-if="list.isError.value" @retry="list.refetch()" />
      <EmptyState v-else-if="items.length === 0" />
      <template v-else>
        <TransactionList :items="items" @select="openForm" />
        <div v-if="list.hasNextPage.value" class="mt-4 flex justify-center">
          <button type="button" class="btn-ghost border border-border" :disabled="list.isFetchingNextPage.value" @click="list.fetchNextPage()">
            {{ $t('common.loadMore') }}
          </button>
        </div>
      </template>
    </section>

    <TransactionForm v-model="formOpen" :editing="editing" />
  </div>
</template>
