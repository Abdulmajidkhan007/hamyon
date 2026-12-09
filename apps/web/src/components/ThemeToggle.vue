<script setup lang="ts">
import { Moon, Sun } from 'lucide-vue-next';
import { storeToRefs } from 'pinia';
import { usePreferencesStore } from '@/stores/preferences';

const { theme } = storeToRefs(usePreferencesStore());
const isDark = (): boolean => document.documentElement.classList.contains('dark');
const toggle = (): void => void (theme.value = isDark() ? 'light' : 'dark');
</script>

<template>
  <button type="button" class="btn-ghost p-2" :aria-label="$t('settings.theme')" @click="toggle">
    <Sun class="hidden size-5 dark:block" />
    <Moon class="size-5 dark:hidden" />
  </button>
</template>
