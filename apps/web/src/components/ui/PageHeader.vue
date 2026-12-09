<script setup lang="ts">
defineProps<{ title: string }>();
</script>

<template>
  <header class="mb-5 flex flex-wrap items-center justify-between gap-3">
    <h1 class="text-2xl font-bold tracking-tight">{{ title }}</h1>
    <div class="flex flex-wrap items-center gap-2"><slot /></div>
  </header>
</template>
