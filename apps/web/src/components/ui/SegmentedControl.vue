<script setup lang="ts" generic="T extends string">
const model = defineModel<T>({ required: true });
defineProps<{ options: { value: T; label: string }[]; label?: string }>();
</script>

<template>
  <div class="inline-flex rounded-xl bg-muted p-1" role="radiogroup" :aria-label="label">
    <button
      v-for="o in options"
      :key="o.value"
      type="button"
      role="radio"
      :aria-checked="model === o.value"
      class="rounded-lg px-3 py-1.5 text-sm font-medium transition"
      :class="model === o.value ? 'bg-card text-fg shadow-sm' : 'text-fg-muted hover:text-fg'"
      @click="model = o.value"
    >
      {{ o.label }}
    </button>
  </div>
</template>
