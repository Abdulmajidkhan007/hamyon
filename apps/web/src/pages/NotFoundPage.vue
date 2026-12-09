<template>
  <div class="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
    <p class="text-6xl font-bold text-brand-600">404</p>
    <h1 class="text-xl font-semibold">{{ $t('notFound.title') }}</h1>
    <RouterLink to="/" class="btn-primary">{{ $t('notFound.back') }}</RouterLink>
  </div>
</template>
