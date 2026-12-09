<script setup lang="ts">
import type { CreateTransactionInput, TransactionDto, TransactionKind } from '@hamyon/shared';
import { useMutation } from '@tanstack/vue-query';
import { computed, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { transactionsApi } from '@/api';
import { useAccounts, useCategories, useDeleteTransaction, useInvalidateMoney } from '@/composables/queries';
import { useErrorMessage } from '@/composables/useErrorMessage';
import { useToast } from '@/composables/useToast';
import { todayIso } from '@/lib/dates';
import AppModal from './ui/AppModal.vue';
import SegmentedControl from './ui/SegmentedControl.vue';

const open = defineModel<boolean>({ required: true });
const props = defineProps<{ editing?: TransactionDto | null }>();

const { t } = useI18n();
const toast = useToast();
const errorMessage = useErrorMessage('tx');
const invalidate = useInvalidateMoney();
const { data: accounts } = useAccounts();
const { data: categories } = useCategories();
const remove = useDeleteTransaction();

const form = reactive({
  kind: 'expense' as TransactionKind,
  amount: '' as string | number,
  accountId: '',
  toAccountId: '',
  categoryId: '',
  note: '',
  date: todayIso(),
});
const error = ref<string | null>(null);

const activeAccounts = computed(() => (accounts.value ?? []).filter((a) => !a.archived || a.id === form.accountId));
const kindCategories = computed(() => (categories.value ?? []).filter((c) => c.kind === form.kind));
const isEdit = computed(() => !!props.editing);

watch(open, (isOpen) => {
  if (!isOpen) return;
  error.value = null;
  const e = props.editing;
  Object.assign(form, {
    kind: e?.kind ?? 'expense',
    amount: e?.amount ?? '',
    accountId: e?.accountId ?? activeAccounts.value[0]?.id ?? '',
    toAccountId: e?.toAccountId ?? '',
    categoryId: e?.categoryId ?? '',
    note: e?.note ?? '',
    date: e?.date ?? todayIso(),
  });
});

watch(
  () => form.kind,
  () => {
    if (!kindCategories.value.some((c) => c.id === form.categoryId)) form.categoryId = '';
  },
);

function payload(): CreateTransactionInput {
  const base = { amount: Number(form.amount), accountId: form.accountId, note: form.note, date: form.date };
  if (form.kind === 'transfer') return { ...base, kind: 'transfer', toAccountId: form.toAccountId };
  return { ...base, kind: form.kind, categoryId: form.categoryId || null };
}

const save = useMutation({
  mutationFn: () =>
    props.editing
      ? transactionsApi.update(props.editing.id, {
          amount: Number(form.amount),
          note: form.note,
          date: form.date,
          ...(props.editing.kind !== 'transfer' ? { categoryId: form.categoryId || null } : {}),
        })
      : transactionsApi.create(payload()),
  onSuccess: async () => {
    open.value = false;
    toast.success(t('settings.saved'));
    await invalidate();
  },
  onError: (e) => (error.value = errorMessage(e)),
});

async function onDelete(): Promise<void> {
  if (!props.editing || !confirm(t('common.confirmDelete'))) return;
  await remove.mutateAsync(props.editing);
  open.value = false;
}

const kindOptions = computed(() =>
  (['expense', 'income', 'transfer'] as const).map((k) => ({ value: k, label: t(`kind.${k}`) })),
);
const valid = computed(() => Number(form.amount) > 0 && form.accountId && (form.kind !== 'transfer' || form.toAccountId));
</script>

<template>
  <AppModal v-model="open" :title="isEdit ? $t('tx.editTitle') : $t('tx.new')">
    <form class="space-y-4" @submit.prevent="valid && save.mutate()">
      <SegmentedControl v-if="!isEdit" v-model="form.kind" :options="kindOptions" class="w-full [&>button]:flex-1" />

      <div>
        <label class="label" for="tx-amount">{{ $t('tx.amount') }}</label>
        <input id="tx-amount" v-model="form.amount" class="input text-lg font-semibold" type="number" inputmode="decimal" min="0.01" step="0.01" required />
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="label" for="tx-account">{{ $t('tx.account') }}</label>
          <select id="tx-account" v-model="form.accountId" class="input" :disabled="isEdit" required>
            <option v-for="a in activeAccounts" :key="a.id" :value="a.id">{{ a.name }} · {{ a.currency }}</option>
          </select>
        </div>
        <div v-if="form.kind === 'transfer'">
          <label class="label" for="tx-to">{{ $t('tx.toAccount') }}</label>
          <select id="tx-to" v-model="form.toAccountId" class="input" :disabled="isEdit" required>
            <option v-for="a in activeAccounts.filter((x) => x.id !== form.accountId)" :key="a.id" :value="a.id">
              {{ a.name }} · {{ a.currency }}
            </option>
          </select>
        </div>
        <div v-else>
          <label class="label" for="tx-category">{{ $t('tx.category') }}</label>
          <select id="tx-category" v-model="form.categoryId" class="input">
            <option value="">{{ $t('tx.noCategory') }}</option>
            <option v-for="c in kindCategories" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="label" for="tx-date">{{ $t('tx.date') }}</label>
          <input id="tx-date" v-model="form.date" class="input" type="date" :max="todayIso()" required />
        </div>
        <div>
          <label class="label" for="tx-note">{{ $t('tx.note') }}</label>
          <input id="tx-note" v-model="form.note" class="input" maxlength="200" />
        </div>
      </div>

      <p v-if="error" class="text-sm text-expense" role="alert">{{ error }}</p>

      <div class="flex flex-wrap justify-between gap-2 pt-2">
        <button v-if="isEdit" type="button" class="btn-ghost text-expense" @click="onDelete">{{ $t('common.delete') }}</button>
        <span v-else />
        <div class="flex gap-2">
          <button type="button" class="btn-ghost" @click="open = false">{{ $t('common.cancel') }}</button>
          <button type="submit" class="btn-primary" :disabled="!valid || save.isPending.value">{{ $t('common.save') }}</button>
        </div>
      </div>
    </form>
  </AppModal>
</template>
