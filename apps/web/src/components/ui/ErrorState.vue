<script setup lang="ts">
defineEmits<{ retry: [] }>();
</script>

<template>
  <div class="flex flex-col items-center gap-3 py-10 text-center" role="alert">
    <p class="text-sm text-expense">{{ $t('common.error') }}</p>
    <button type="button" class="btn-ghost border border-border" @click="$emit('retry')">{{ $t('common.retry') }}</button>
  </div>
</template>
