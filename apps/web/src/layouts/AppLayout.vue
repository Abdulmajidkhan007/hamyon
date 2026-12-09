<script setup lang="ts">
import { LogOut, Menu, X } from 'lucide-vue-next';
import { useQueryClient } from '@tanstack/vue-query';
import { ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { NAV_ITEMS } from '@/components/AppNav';
import BrandMark from '@/components/BrandMark.vue';
import ThemeToggle from '@/components/ThemeToggle.vue';
import { useAuthStore } from '@/stores/auth';

const auth = useAuthStore();
const route = useRoute();
const router = useRouter();
const queryClient = useQueryClient();
const drawer = ref(false);

watch(() => route.fullPath, () => (drawer.value = false));

async function logout(): Promise<void> {
  await auth.logout();
  queryClient.clear();
  await router.push({ name: 'login' });
}
</script>

<template>
  <div class="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr]">
    <!-- Desktop / planshet (lg+): yon panel -->
    <aside class="sticky top-0 hidden h-dvh flex-col border-r border-border bg-card p-4 lg:flex">
      <BrandMark class="mb-6 px-2" />
      <nav class="flex flex-1 flex-col gap-1" aria-label="Main">
        <RouterLink
          v-for="item in NAV_ITEMS"
          :key="item.name"
          :to="{ name: item.name }"
          class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-fg-muted transition hover:bg-muted hover:text-fg"
          exact-active-class="!bg-brand-50 !text-brand-700 dark:!bg-brand-500/10 dark:!text-brand-500"
        >
          <component :is="item.icon" class="size-5" />
          {{ $t(item.label) }}
        </RouterLink>
      </nav>
      <div class="flex items-center justify-between gap-2 border-t border-border pt-4">
        <div class="min-w-0">
          <p class="truncate text-sm font-medium">{{ auth.user?.name }}</p>
          <p class="truncate text-xs text-fg-muted">{{ auth.user?.email }}</p>
        </div>
        <div class="flex">
          <ThemeToggle />
          <button type="button" class="btn-ghost p-2" :aria-label="$t('auth.logout')" @click="logout">
            <LogOut class="size-5" />
          </button>
        </div>
      </div>
    </aside>

    <div class="flex min-w-0 flex-col">
      <!-- Mobil: yuqori panel -->
      <header class="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-card/90 px-4 py-3 backdrop-blur lg:hidden">
        <BrandMark />
        <div class="flex">
          <ThemeToggle />
          <button type="button" class="btn-ghost p-2" aria-label="Menu" :aria-expanded="drawer" @click="drawer = !drawer">
            <X v-if="drawer" class="size-5" />
            <Menu v-else class="size-5" />
          </button>
        </div>
      </header>

      <Transition enter-from-class="opacity-0 -translate-y-2" leave-to-class="opacity-0" enter-active-class="transition" leave-active-class="transition">
        <nav v-if="drawer" class="fixed inset-x-0 top-[3.6rem] z-30 border-b border-border bg-card p-3 shadow-lg lg:hidden" aria-label="Menu">
          <RouterLink
            v-for="item in NAV_ITEMS"
            :key="item.name"
            :to="{ name: item.name }"
            class="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium hover:bg-muted"
          >
            <component :is="item.icon" class="size-5 text-fg-muted" />
            {{ $t(item.label) }}
          </RouterLink>
          <button type="button" class="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-expense hover:bg-muted" @click="logout">
            <LogOut class="size-5" /> {{ $t('auth.logout') }}
          </button>
        </nav>
      </Transition>

      <main class="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-24 sm:px-6 lg:px-8 lg:pt-8 lg:pb-10">
        <RouterView />
      </main>

      <!-- Mobil: pastki navigatsiya -->
      <nav
        class="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
        aria-label="Tabs"
      >
        <RouterLink
          v-for="item in NAV_ITEMS.filter((i) => i.primary)"
          :key="item.name"
          :to="{ name: item.name }"
          class="flex flex-col items-center gap-1 py-2 text-[11px] font-medium text-fg-muted"
          exact-active-class="!text-brand-600"
        >
          <component :is="item.icon" class="size-5" />
          {{ $t(item.label) }}
        </RouterLink>
      </nav>
    </div>
  </div>
</template>
