<script setup lang="ts">
defineProps<{ label: string; value: string; tone?: 'income' | 'expense' | 'default' }>();
</script>

<template>
  <div class="card">
    <p class="text-sm text-fg-muted">{{ label }}</p>
    <p
      class="mt-1 truncate text-xl font-semibold tabular-nums sm:text-2xl"
      :class="{ 'text-income': tone === 'income', 'text-expense': tone === 'expense' }"
      :title="value"
    >
      {{ value }}
    </p>
    <slot />
  </div>
</template>
