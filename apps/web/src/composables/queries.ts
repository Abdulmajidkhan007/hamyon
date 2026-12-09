import type { TransactionDto } from '@hamyon/shared';
import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import { computed, type MaybeRefOrGetter, toValue } from 'vue';
import { accountsApi, analyticsApi, budgetsApi, categoriesApi, type TransactionFilters, transactionsApi } from '@/api';

export const keys = {
  accounts: ['accounts'] as const,
  categories: ['categories'] as const,
  transactions: ['transactions'] as const,
  budgets: ['budgets'] as const,
  summary: ['summary'] as const,
};

export const useAccounts = () => useQuery({ queryKey: keys.accounts, queryFn: accountsApi.list });
export const useCategories = () => useQuery({ queryKey: keys.categories, queryFn: categoriesApi.list });

export function useCategoryMap() {
  const { data } = useCategories();
  return computed(() => new Map((data.value ?? []).map((c) => [c.id, c])));
}

export function useAccountMap() {
  const { data } = useAccounts();
  return computed(() => new Map((data.value ?? []).map((a) => [a.id, a])));
}

export function useTransactions(filters: MaybeRefOrGetter<TransactionFilters>, limit = 30) {
  return useInfiniteQuery({
    queryKey: computed(() => [...keys.transactions, toValue(filters), limit]),
    queryFn: ({ pageParam }) => transactionsApi.list(toValue(filters), pageParam, limit),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    placeholderData: keepPreviousData,
  });
}

export const useBudgets = (month: MaybeRefOrGetter<string>) =>
  useQuery({
    queryKey: computed(() => [...keys.budgets, toValue(month)]),
    queryFn: () => budgetsApi.list(toValue(month)),
    placeholderData: keepPreviousData,
  });

export const useSummary = (range: MaybeRefOrGetter<{ from: string; to: string }>) =>
  useQuery({
    queryKey: computed(() => [...keys.summary, toValue(range)]),
    queryFn: () => analyticsApi.summary(toValue(range).from, toValue(range).to),
    placeholderData: keepPreviousData,
  });

/** Pul harakati o'zgarsa qoldiq, budjet va hisobot ham eskiradi. */
export function useInvalidateMoney() {
  const qc = useQueryClient();
  return () =>
    Promise.all(
      [keys.transactions, keys.accounts, keys.budgets, keys.summary].map((queryKey) => qc.invalidateQueries({ queryKey })),
    );
}

export function useDeleteTransaction() {
  const invalidate = useInvalidateMoney();
  return useMutation({ mutationFn: (t: TransactionDto) => transactionsApi.remove(t.id), onSuccess: invalidate });
}
