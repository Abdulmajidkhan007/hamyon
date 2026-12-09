<script setup lang="ts">
import AuthLayout from '@/layouts/AuthLayout.vue';
import { loginSchema } from '@hamyon/shared';
import { onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useErrorMessage } from '@/composables/useErrorMessage';
import { useFormErrors } from '@/composables/useFormErrors';
import { isApiReachable } from '@/lib/http';
import { useAuthStore } from '@/stores/auth';

const auth = useAuthStore();
const route = useRoute();
const router = useRouter();
const errorMessage = useErrorMessage();
const { errors, validate } = useFormErrors(loginSchema);

const form = reactive({ email: '', password: '' });
const pending = ref(false);
const serverError = ref<string | null>(route.query.expired ? 'expired' : null);
const apiDown = ref(false);
onMounted(async () => (apiDown.value = !(await isApiReachable())));

async function submit(): Promise<void> {
  const data = validate(form);
  if (!data) return;
  pending.value = true;
  serverError.value = null;
  try {
    await auth.login(data);
    const redirect = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/') ? route.query.redirect : '/';
    await router.replace(redirect);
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
      <h1 class="text-2xl font-bold">{{ $t('auth.login') }}</h1>
      <p class="mt-1 mb-6 text-sm text-fg-muted">{{ $t('app.tagline') }}</p>

      <p v-if="apiDown" class="mb-4 rounded-xl bg-amber-500/10 px-3 py-2 text-sm text-amber-700 dark:text-amber-400" role="status">
        {{ $t('auth.apiDown') }}
      </p>
      <p v-if="serverError" class="mb-4 rounded-xl bg-red-500/10 px-3 py-2 text-sm text-expense" role="alert">
        {{ serverError === 'expired' ? $t('auth.sessionExpired') : serverError }}
      </p>

      <form class="space-y-4" novalidate @submit.prevent="submit">
        <div>
          <label class="label" for="email">{{ $t('auth.email') }}</label>
          <input id="email" v-model.trim="form.email" class="input" type="email" autocomplete="email" required :aria-invalid="!!errors.email" />
          <p v-if="errors.email" class="mt-1 text-xs text-expense">{{ errors.email }}</p>
        </div>
        <div>
          <label class="label" for="password">{{ $t('auth.password') }}</label>
          <input id="password" v-model="form.password" class="input" type="password" autocomplete="current-password" required />
        </div>
        <button type="submit" class="btn-primary w-full" :disabled="pending">{{ $t('auth.login') }}</button>
      </form>

      <p class="mt-6 text-center text-sm text-fg-muted">
        {{ $t('auth.noAccount') }}
        <RouterLink :to="{ name: 'register' }" class="font-medium text-brand-600 hover:underline">{{ $t('auth.register') }}</RouterLink>
      </p>
    </div>
  </AuthLayout>
</template>
