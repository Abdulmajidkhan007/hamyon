<script setup lang="ts">
import { useMutation } from '@tanstack/vue-query';
import { Sparkles } from 'lucide-vue-next';
import { computed, ref, watchEffect } from 'vue';
import { useI18n } from 'vue-i18n';
import { transactionsApi } from '@/api';
import { useAccounts, useInvalidateMoney } from '@/composables/queries';
import { useErrorMessage } from '@/composables/useErrorMessage';
import { useToast } from '@/composables/useToast';
import { todayIso } from '@/lib/dates';

const { t } = useI18n();
const toast = useToast();
const errorMessage = useErrorMessage('quick');
const invalidate = useInvalidateMoney();
const { data: accounts } = useAccounts();

const text = ref('');
const accountId = ref('');
const active = computed(() => (accounts.value ?? []).filter((a) => !a.archived));
watchEffect(() => {
  if (!accountId.value && active.value[0]) accountId.value = active.value[0].id;
});

const mutation = useMutation({
  mutationFn: () => transactionsApi.quick({ text: text.value, accountId: accountId.value, today: todayIso() }),
  onSuccess: async (items) => {
    text.value = '';
    toast.success(t('quick.added', { n: items.length }));
    await invalidate();
  },
  onError: (e) => toast.error(errorMessage(e)),
});
</script>

<template>
  <form class="card" @submit.prevent="text.trim() && accountId && mutation.mutate()">
    <label for="quick" class="mb-2 flex items-center gap-2 text-sm font-semibold">
      <Sparkles class="size-4 text-brand-600" /> {{ $t('quick.title') }}
    </label>
    <div class="flex flex-col gap-2 sm:flex-row">
      <input id="quick" v-model="text" class="input flex-1" :placeholder="$t('quick.placeholder')" maxlength="1000" autocomplete="off" />
      <select v-model="accountId" class="input sm:w-40" :aria-label="$t('tx.account')">
        <option v-for="a in active" :key="a.id" :value="a.id">{{ a.name }}</option>
      </select>
      <button type="submit" class="btn-primary" :disabled="mutation.isPending.value || !text.trim()">{{ $t('common.add') }}</button>
    </div>
    <p class="mt-2 text-xs text-fg-muted">{{ $t('quick.hint') }}</p>
  </form>
</template>
