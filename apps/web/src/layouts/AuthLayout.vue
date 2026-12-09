<script setup lang="ts">
import BrandMark from '@/components/BrandMark.vue';
import ThemeToggle from '@/components/ThemeToggle.vue';
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <header class="flex items-center justify-between p-4 sm:p-6">
      <BrandMark />
      <ThemeToggle />
    </header>
    <main class="flex flex-1 items-center justify-center px-4 pb-12">
      <div class="w-full max-w-sm">
        <slot />
      </div>
    </main>
  </div>
</template>
