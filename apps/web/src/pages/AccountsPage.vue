<script setup lang="ts">
import { type AccountDto, type AccountType, CURRENCIES, type Currency } from '@hamyon/shared';
import { useMutation } from '@tanstack/vue-query';
import { Archive, Banknote, CreditCard, Landmark, PiggyBank, Plus } from 'lucide-vue-next';
import { computed, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { accountsApi } from '@/api';
import AppModal from '@/components/ui/AppModal.vue';
import ErrorState from '@/components/ui/ErrorState.vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import SkeletonList from '@/components/ui/SkeletonList.vue';
import { useAccounts, useInvalidateMoney } from '@/composables/queries';
import { useErrorMessage } from '@/composables/useErrorMessage';
import { useMoney } from '@/composables/useMoney';
import { useToast } from '@/composables/useToast';
import { useAuthStore } from '@/stores/auth';

const ICONS = { cash: Banknote, card: CreditCard, bank: Landmark, savings: PiggyBank } as const;
const TYPES: AccountType[] = ['cash', 'card', 'bank', 'savings'];
const COLORS = ['#10b981', '#0ea5e9', '#6366f1', '#f59e0b', '#ec4899', '#ef4444', '#14b8a6', '#64748b'];

const { t } = useI18n();
const toast = useToast();
const money = useMoney();
const auth = useAuthStore();
const errorMessage = useErrorMessage('accounts');
const invalidate = useInvalidateMoney();
const accounts = useAccounts();

const active = computed(() => (accounts.data.value ?? []).filter((a) => !a.archived));
const archived = computed(() => (accounts.data.value ?? []).filter((a) => a.archived));

const open = ref(false);
const editing = ref<AccountDto | null>(null);
const error = ref<string | null>(null);
const form = reactive({ name: '', type: 'card' as AccountType, currency: 'UZS' as Currency, initialBalance: 0, color: COLORS[0] as string });

function openForm(a: AccountDto | null = null): void {
  editing.value = a;
  error.value = null;
  Object.assign(form, {
    name: a?.name ?? '',
    type: a?.type ?? 'card',
    currency: a?.currency ?? auth.user?.currency ?? 'UZS',
    initialBalance: a?.initialBalance ?? 0,
    color: a?.color ?? COLORS[0],
  });
  open.value = true;
}

const save = useMutation({
  mutationFn: () =>
    editing.value
      ? accountsApi.update(editing.value.id, { name: form.name, type: form.type, color: form.color })
      : accountsApi.create({ ...form, initialBalance: Number(form.initialBalance) }),
  onSuccess: async () => {
    open.value = false;
    toast.success(t('settings.saved'));
    await invalidate();
  },
  onError: (e) => (error.value = errorMessage(e)),
});

const toggleArchive = useMutation({
  mutationFn: (a: AccountDto) => accountsApi.update(a.id, { archived: !a.archived }),
  onSuccess: invalidate,
});

const remove = useMutation({
  mutationFn: (a: AccountDto) => accountsApi.remove(a.id),
  onSuccess: async () => {
    open.value = false;
    await invalidate();
  },
});

function onDelete(): void {
  if (editing.value && confirm(`${t('common.confirmDelete')}\n${t('accounts.deleteWarning')}`)) remove.mutate(editing.value);
}
</script>

<template>
  <div>
    <PageHeader :title="$t('nav.accounts')">
      <button type="button" class="btn-primary" @click="openForm()"><Plus class="size-4" /> {{ $t('accounts.new') }}</button>
    </PageHeader>

    <SkeletonList v-if="accounts.isPending.value" />
    <ErrorState v-else-if="accounts.isError.value" @retry="accounts.refetch()" />
    <template v-else>
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <button
          v-for="a in active"
          :key="a.id"
          type="button"
          class="card flex flex-col gap-6 text-left transition hover:-translate-y-0.5 hover:shadow-md"
          @click="openForm(a)"
        >
          <div class="flex items-center gap-3">
            <span class="flex size-10 items-center justify-center rounded-xl text-white" :style="{ backgroundColor: a.color }">
              <component :is="ICONS[a.type]" class="size-5" />
            </span>
            <div class="min-w-0">
              <p class="truncate font-semibold">{{ a.name }}</p>
              <p class="text-xs text-fg-muted">{{ $t(`accountType.${a.type}`) }} · {{ a.currency }}</p>
            </div>
          </div>
          <p class="text-2xl font-bold tabular-nums" :class="{ 'text-expense': a.balance < 0 }">{{ money(a.balance, a.currency) }}</p>
        </button>
      </div>

      <section v-if="archived.length" class="mt-8">
        <h2 class="mb-3 text-sm font-semibold text-fg-muted">{{ $t('accounts.archived') }}</h2>
        <div class="card divide-y divide-border p-0">
          <div v-for="a in archived" :key="a.id" class="flex items-center justify-between gap-3 px-4 py-3">
            <span class="truncate">{{ a.name }} · {{ money(a.balance, a.currency) }}</span>
            <button type="button" class="btn-ghost text-sm" @click="toggleArchive.mutate(a)">{{ $t('accounts.unarchive') }}</button>
          </div>
        </div>
      </section>
    </template>

    <AppModal v-model="open" :title="editing ? editing.name : $t('accounts.new')">
      <form class="space-y-4" @submit.prevent="form.name.trim() && save.mutate()">
        <div>
          <label class="label" for="acc-name">{{ $t('accounts.name') }}</label>
          <input id="acc-name" v-model="form.name" class="input" maxlength="40" required />
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="label" for="acc-type">{{ $t('accounts.type') }}</label>
            <select id="acc-type" v-model="form.type" class="input">
              <option v-for="tp in TYPES" :key="tp" :value="tp">{{ $t(`accountType.${tp}`) }}</option>
            </select>
          </div>
          <div>
            <label class="label" for="acc-currency">{{ $t('accounts.currency') }}</label>
            <select id="acc-currency" v-model="form.currency" class="input" :disabled="!!editing">
              <option v-for="c in CURRENCIES" :key="c" :value="c">{{ c }}</option>
            </select>
          </div>
        </div>
        <div v-if="!editing">
          <label class="label" for="acc-initial">{{ $t('accounts.initialBalance') }}</label>
          <input id="acc-initial" v-model.number="form.initialBalance" class="input" type="number" step="0.01" inputmode="decimal" />
        </div>
        <fieldset>
          <legend class="label">{{ $t('accounts.color') }}</legend>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="c in COLORS"
              :key="c"
              type="button"
              class="size-8 rounded-full ring-offset-2 ring-offset-card transition"
              :class="{ 'ring-2 ring-fg': form.color === c }"
              :style="{ backgroundColor: c }"
              :aria-label="c"
              :aria-pressed="form.color === c"
              @click="form.color = c"
            />
          </div>
        </fieldset>
        <p v-if="error" class="text-sm text-expense" role="alert">{{ error }}</p>
        <div class="flex flex-wrap justify-between gap-2 pt-2">
          <div v-if="editing" class="flex gap-1">
            <button type="button" class="btn-ghost text-expense" @click="onDelete">{{ $t('common.delete') }}</button>
            <button type="button" class="btn-ghost" @click="toggleArchive.mutate(editing); open = false">
              <Archive class="size-4" /> {{ $t('accounts.archive') }}
            </button>
          </div>
          <span v-else />
          <button type="submit" class="btn-primary" :disabled="save.isPending.value">{{ $t('common.save') }}</button>
        </div>
      </form>
    </AppModal>
  </div>
</template>
