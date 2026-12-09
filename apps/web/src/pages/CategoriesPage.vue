<script setup lang="ts">
import type { CategoryDto } from '@hamyon/shared';
import { useMutation, useQueryClient } from '@tanstack/vue-query';
import { Plus } from 'lucide-vue-next';
import { computed, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { categoriesApi } from '@/api';
import AppModal from '@/components/ui/AppModal.vue';
import ErrorState from '@/components/ui/ErrorState.vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import SegmentedControl from '@/components/ui/SegmentedControl.vue';
import SkeletonList from '@/components/ui/SkeletonList.vue';
import { keys, useCategories, useInvalidateMoney } from '@/composables/queries';
import { useErrorMessage } from '@/composables/useErrorMessage';

type Kind = CategoryDto['kind'];
const COLORS = ['#16a34a', '#0ea5e9', '#f59e0b', '#6366f1', '#ec4899', '#ef4444', '#8b5cf6', '#f97316', '#14b8a6', '#64748b'];

const { t } = useI18n();
const qc = useQueryClient();
const invalidateMoney = useInvalidateMoney();
const errorMessage = useErrorMessage('categories');
const categories = useCategories();

const kind = ref<Kind>('expense');
const visible = computed(() => (categories.data.value ?? []).filter((c) => c.kind === kind.value));
const kindOptions = computed(() => (['expense', 'income'] as const).map((k) => ({ value: k, label: t(`kind.${k}`) })));

const open = ref(false);
const editing = ref<CategoryDto | null>(null);
const error = ref<string | null>(null);
const form = reactive({ name: '', color: COLORS[0] as string });

function openForm(c: CategoryDto | null = null): void {
  editing.value = c;
  error.value = null;
  Object.assign(form, { name: c?.name ?? '', color: c?.color ?? COLORS[0] });
  open.value = true;
}

const refresh = async (): Promise<void> => {
  open.value = false;
  await qc.invalidateQueries({ queryKey: keys.categories });
};

const save = useMutation({
  mutationFn: () =>
    editing.value
      ? categoriesApi.update(editing.value.id, form)
      : categoriesApi.create({ ...form, kind: kind.value, icon: 'tag' }),
  onSuccess: refresh,
  onError: (e) => (error.value = errorMessage(e)),
});

const remove = useMutation({
  mutationFn: (c: CategoryDto) => categoriesApi.remove(c.id),
  onSuccess: async () => {
    await refresh();
    await invalidateMoney();
  },
});

function onDelete(): void {
  if (editing.value && confirm(`${t('common.confirmDelete')}\n${t('categories.deleteWarning')}`)) remove.mutate(editing.value);
}
</script>

<template>
  <div>
    <PageHeader :title="$t('nav.categories')">
      <SegmentedControl v-model="kind" :options="kindOptions" />
      <button type="button" class="btn-primary" @click="openForm()"><Plus class="size-4" /> {{ $t('common.add') }}</button>
    </PageHeader>

    <SkeletonList v-if="categories.isPending.value" />
    <ErrorState v-else-if="categories.isError.value" @retry="categories.refetch()" />
    <div v-else class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <button
        v-for="c in visible"
        :key="c.id"
        type="button"
        class="card flex items-center gap-3 !py-3 text-left transition hover:shadow-md"
        @click="openForm(c)"
      >
        <span class="flex size-9 items-center justify-center rounded-full font-semibold text-white" :style="{ backgroundColor: c.color }">
          {{ c.name.charAt(0) }}
        </span>
        <span class="truncate font-medium">{{ c.name }}</span>
      </button>
    </div>

    <AppModal v-model="open" :title="editing ? editing.name : $t('categories.new')">
      <form class="space-y-4" @submit.prevent="form.name.trim() && save.mutate()">
        <div>
          <label class="label" for="cat-name">{{ $t('categories.name') }}</label>
          <input id="cat-name" v-model="form.name" class="input" maxlength="40" required />
        </div>
        <fieldset>
          <legend class="label">{{ $t('accounts.color') }}</legend>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="c in COLORS"
              :key="c"
              type="button"
              class="size-8 rounded-full ring-offset-2 ring-offset-card"
              :class="{ 'ring-2 ring-fg': form.color === c }"
              :style="{ backgroundColor: c }"
              :aria-label="c"
              :aria-pressed="form.color === c"
              @click="form.color = c"
            />
          </div>
        </fieldset>
        <p v-if="error" class="text-sm text-expense" role="alert">{{ error }}</p>
        <div class="flex justify-between gap-2 pt-2">
          <button v-if="editing" type="button" class="btn-ghost text-expense" @click="onDelete">{{ $t('common.delete') }}</button>
          <span v-else />
          <button type="submit" class="btn-primary" :disabled="save.isPending.value">{{ $t('common.save') }}</button>
        </div>
      </form>
    </AppModal>
  </div>
</template>
