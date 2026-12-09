import type { LoginInput, RegisterInput, UpdateProfileInput, UserDto } from '@hamyon/shared';
import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { authApi, meApi } from '@/api';
import { refreshSession, session } from '@/lib/http';

export const useAuthStore = defineStore('auth', () => {
  const user = ref<UserDto | null>(null);
  const ready = ref(false);
  const isAuthenticated = computed(() => user.value !== null);

  /** Ilova ochilganda: saqlangan refresh token bo'lsa sessiyani tiklaydi. */
  async function init(): Promise<void> {
    if (ready.value) return;
    try {
      if (session.refreshToken() && (await refreshSession())) user.value = await meApi.get();
    } catch {
      session.clear();
    } finally {
      ready.value = true;
    }
  }

  async function login(input: LoginInput): Promise<void> {
    const res = await authApi.login(input);
    session.setTokens(res);
    user.value = res.user;
  }

  async function register(input: RegisterInput): Promise<void> {
    const res = await authApi.register(input);
    session.setTokens(res);
    user.value = res.user;
  }

  async function logout(): Promise<void> {
    const token = session.refreshToken();
    session.clear();
    user.value = null;
    if (token) await authApi.logout(token).catch(() => undefined);
  }

  async function updateProfile(input: UpdateProfileInput): Promise<void> {
    user.value = await meApi.update(input);
  }

  /** Server sessiyani bekor qilgan (refresh yaroqsiz) — faqat mahalliy holatni tozalaymiz. */
  function expire(): void {
    session.clear();
    user.value = null;
  }

  return { user, ready, isAuthenticated, init, login, register, logout, updateProfile, expire };
});
