import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { createPinia } from 'pinia';
import { createApp, watch } from 'vue';
import App from './App.vue';
import './assets/main.css';
import { i18n } from './i18n';
import { ApiError, session } from './lib/http';
import { router } from './router';
import { useAuthStore } from './stores/auth';
import { usePreferencesStore } from './stores/preferences';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, e) => !(e instanceof ApiError && e.status < 500) && count < 2,
    },
  },
});

const app = createApp(App).use(createPinia()).use(i18n).use(router).use(VueQueryPlugin, { queryClient });

const prefs = usePreferencesStore();
watch(
  () => prefs.locale,
  (l) => (i18n.global.locale.value = l),
  { immediate: true },
);

session.onExpired(() => {
  useAuthStore().expire();
  queryClient.clear();
  void router.push({ name: 'login', query: { expired: '1' } });
});

app.mount('#app');
