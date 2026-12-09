<script setup lang="ts">
withDefaults(defineProps<{ rows?: number }>(), { rows: 4 });
</script>

<template>
  <div class="space-y-3" :aria-label="$t('common.loading')" aria-busy="true">
    <div v-for="i in rows" :key="i" class="h-12 animate-pulse rounded-xl bg-muted" />
  </div>
</template>
