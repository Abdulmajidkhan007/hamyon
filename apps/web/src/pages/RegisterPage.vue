<script setup lang="ts">
import AuthLayout from '@/layouts/AuthLayout.vue';
import { CURRENCIES, type Currency, registerSchema } from '@hamyon/shared';
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useErrorMessage } from '@/composables/useErrorMessage';
import { useFormErrors } from '@/composables/useFormErrors';
import { useAuthStore } from '@/stores/auth';

const auth = useAuthStore();
const router = useRouter();
const errorMessage = useErrorMessage();
const { errors, validate } = useFormErrors(registerSchema);

const form = reactive<{ name: string; email: string; password: string; currency: Currency }>({
  name: '',
  email: '',
  password: '',
  currency: 'UZS',
});
const pending = ref(false);
const serverError = ref<string | null>(null);

async function submit(): Promise<void> {
  const data = validate(form);
  if (!data) return;
  pending.value = true;
  serverError.value = null;
  try {
    await auth.register(data);
    await router.replace('/');
  } catch (e) {
    serverError.value = errorMessage(e);
  } finally {
    pending.value = false;
  }
}
</script>

<template>
  <AuthLayout>
    <div class="card">
      <h1 class="mb-6 text-2xl font-bold">{{ $t('auth.register') }}</h1>

      <p v-if="serverError" class="mb-4 rounded-xl bg-red-500/10 px-3 py-2 text-sm text-expense" role="alert">{{ serverError }}</p>

      <form class="space-y-4" novalidate @submit.prevent="submit">
        <div>
          <label class="label" for="name">{{ $t('auth.name') }}</label>
          <input id="name" v-model.trim="form.name" class="input" autocomplete="name" required :aria-invalid="!!errors.name" />
          <p v-if="errors.name" class="mt-1 text-xs text-expense">{{ errors.name }}</p>
        </div>
        <div>
          <label class="label" for="email">{{ $t('auth.email') }}</label>
          <input id="email" v-model.trim="form.email" class="input" type="email" autocomplete="email" required :aria-invalid="!!errors.email" />
          <p v-if="errors.email" class="mt-1 text-xs text-expense">{{ errors.email }}</p>
        </div>
        <div>
          <label class="label" for="password">{{ $t('auth.password') }}</label>
          <input
            id="password"
            v-model="form.password"
            class="input"
            type="password"
            autocomplete="new-password"
            required
            :aria-invalid="!!errors.password"
          />
          <p class="mt-1 text-xs" :class="errors.password ? 'text-expense' : 'text-fg-muted'">{{ $t('auth.passwordHint') }}</p>
        </div>
        <div>
          <label class="label" for="currency">{{ $t('auth.currency') }}</label>
          <select id="currency" v-model="form.currency" class="input">
            <option v-for="c in CURRENCIES" :key="c" :value="c">{{ c }}</option>
          </select>
        </div>
        <button type="submit" class="btn-primary w-full" :disabled="pending">{{ $t('auth.register') }}</button>
      </form>

      <p class="mt-6 text-center text-sm text-fg-muted">
        {{ $t('auth.haveAccount') }}
        <RouterLink :to="{ name: 'login' }" class="font-medium text-brand-600 hover:underline">{{ $t('auth.login') }}</RouterLink>
      </p>
    </div>
  </AuthLayout>
</template>
