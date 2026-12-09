<script setup lang="ts">
import { CURRENCIES, type Currency } from '@hamyon/shared';
import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { storeToRefs } from 'pinia';
import { computed, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { authApi, meApi } from '@/api';
import PageHeader from '@/components/ui/PageHeader.vue';
import SegmentedControl from '@/components/ui/SegmentedControl.vue';
import { useInvalidateMoney } from '@/composables/queries';
import { useErrorMessage } from '@/composables/useErrorMessage';
import { useToast } from '@/composables/useToast';
import { session } from '@/lib/http';
import type { AppLocale } from '@/lib/money';
import { useAuthStore } from '@/stores/auth';
import { type ThemeMode, usePreferencesStore } from '@/stores/preferences';

const { t } = useI18n();
const toast = useToast();
const router = useRouter();
const qc = useQueryClient();
const auth = useAuthStore();
const invalidateMoney = useInvalidateMoney();
const errorMessage = useErrorMessage('settings');
const { theme, locale } = storeToRefs(usePreferencesStore());

const themeOptions = computed(() =>
  (['system', 'light', 'dark'] as const).map((v) => ({
    value: v as ThemeMode,
    label: t(`settings.theme${v.charAt(0).toUpperCase()}${v.slice(1)}`),
  })),
);
const localeOptions: { value: AppLocale; label: string }[] = [
  { value: 'uz', label: "O'zbekcha" },
  { value: 'ru', label: 'Русский' },
];

const profile = reactive({ name: auth.user?.name ?? '', currency: (auth.user?.currency ?? 'UZS') as Currency });
const saveProfile = useMutation({
  mutationFn: () => auth.updateProfile(profile),
  onSuccess: async () => {
    toast.success(t('settings.saved'));
    await invalidateMoney();
  },
  onError: (e) => toast.error(errorMessage(e)),
});

const passwords = reactive({ currentPassword: '', newPassword: '' });
const passwordError = ref<string | null>(null);
const changePassword = useMutation({
  mutationFn: () => authApi.changePassword(passwords),
  onSuccess: (tokens) => {
    session.setTokens(tokens);
    Object.assign(passwords, { currentPassword: '', newPassword: '' });
    passwordError.value = null;
    toast.success(t('settings.passwordChanged'));
  },
  onError: (e) => (passwordError.value = errorMessage(e)),
});

async function deleteAccount(): Promise<void> {
  if (!confirm(t('settings.deleteAccountWarning'))) return;
  await meApi.remove();
  auth.expire();
  qc.clear();
  await router.replace({ name: 'register' });
}
</script>

<template>
  <div class="max-w-2xl">
    <PageHeader :title="$t('nav.settings')" />

    <section class="card">
      <h2 class="mb-4 font-semibold">{{ $t('settings.profile') }}</h2>
      <form class="space-y-4" @submit.prevent="profile.name.trim() && saveProfile.mutate()">
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="label" for="s-name">{{ $t('auth.name') }}</label>
            <input id="s-name" v-model="profile.name" class="input" maxlength="60" required />
          </div>
          <div>
            <label class="label" for="s-currency">{{ $t('auth.currency') }}</label>
            <select id="s-currency" v-model="profile.currency" class="input">
              <option v-for="c in CURRENCIES" :key="c" :value="c">{{ c }}</option>
            </select>
          </div>
        </div>
        <p class="text-sm text-fg-muted">{{ auth.user?.email }}</p>
        <button type="submit" class="btn-primary" :disabled="saveProfile.isPending.value">{{ $t('common.save') }}</button>
      </form>
    </section>

    <section class="card mt-4 space-y-4">
      <h2 class="font-semibold">{{ $t('settings.appearance') }}</h2>
      <div class="flex flex-wrap items-center justify-between gap-3">
        <span class="text-sm">{{ $t('settings.theme') }}</span>
        <SegmentedControl v-model="theme" :options="themeOptions" :label="$t('settings.theme')" />
      </div>
      <div class="flex flex-wrap items-center justify-between gap-3">
        <span class="text-sm">{{ $t('settings.language') }}</span>
        <SegmentedControl v-model="locale" :options="localeOptions" :label="$t('settings.language')" />
      </div>
    </section>

    <section class="card mt-4">
      <h2 class="mb-4 font-semibold">{{ $t('settings.security') }}</h2>
      <form class="space-y-4" @submit.prevent="passwords.newPassword.length >= 8 && changePassword.mutate()">
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="label" for="s-cur">{{ $t('settings.currentPassword') }}</label>
            <input id="s-cur" v-model="passwords.currentPassword" class="input" type="password" autocomplete="current-password" required />
          </div>
          <div>
            <label class="label" for="s-new">{{ $t('settings.newPassword') }}</label>
            <input id="s-new" v-model="passwords.newPassword" class="input" type="password" autocomplete="new-password" minlength="8" required />
          </div>
        </div>
        <p v-if="passwordError" class="text-sm text-expense" role="alert">{{ passwordError }}</p>
        <button type="submit" class="btn-primary" :disabled="changePassword.isPending.value">{{ $t('settings.changePassword') }}</button>
      </form>
    </section>

    <section class="card mt-4 border-red-500/40">
      <h2 class="mb-2 font-semibold text-expense">{{ $t('settings.danger') }}</h2>
      <p class="mb-4 text-sm text-fg-muted">{{ $t('settings.deleteAccountWarning') }}</p>
      <button type="button" class="btn-danger" @click="deleteAccount">{{ $t('settings.deleteAccount') }}</button>
    </section>
  </div>
</template>
