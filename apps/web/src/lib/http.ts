import type { ApiErrorDto, AuthTokensDto } from '@hamyon/shared';

const BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? '/api';
const REFRESH_KEY = 'hamyon:refresh';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fieldErrors: Record<string, string[]> = {},
  ) {
    super(message);
  }
}

/**
 * Access token faqat xotirada (XSS bilan localStorage'dan o'qib bo'lmasin);
 * refresh token localStorage'da — sahifa yangilansa sessiya saqlansin.
 * Refresh har ishlatilganda almashadi, qayta ishlatilsa server butun oilani bekor qiladi.
 */
let accessToken: string | null = null;
let refreshing: Promise<boolean> | null = null;
let onSessionExpired: () => void = () => {};

export const session = {
  setTokens(t: AuthTokensDto): void {
    accessToken = t.accessToken;
    localStorage.setItem(REFRESH_KEY, t.refreshToken);
  },
  clear(): void {
    accessToken = null;
    localStorage.removeItem(REFRESH_KEY);
  },
  refreshToken: (): string | null => localStorage.getItem(REFRESH_KEY),
  onExpired(cb: () => void): void {
    onSessionExpired = cb;
  },
};

type Query = Record<string, string | number | undefined | null>;

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  query?: Query;
}

function buildUrl(path: string, query?: Query): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query ?? {})) if (v !== undefined && v !== null && v !== '') params.set(k, String(v));
  const qs = params.toString();
  return `${BASE_URL}${path}${qs ? `?${qs}` : ''}`;
}

async function toError(res: Response): Promise<ApiError> {
  const body = (await res.json().catch(() => null)) as Partial<ApiErrorDto> | null;
  return new ApiError(res.status, body?.code ?? 'http_error', body?.message ?? res.statusText, body?.fieldErrors);
}

/** Bir vaqtda kelgan 401 lar bitta refresh so'rovini kutadi (refresh_race bo'lmasin). */
export function refreshSession(): Promise<boolean> {
  refreshing ??= (async () => {
    const refreshToken = session.refreshToken();
    if (!refreshToken) return false;
    const res = await fetch(buildUrl('/auth/refresh'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) {
      session.clear();
      return false;
    }
    session.setTokens((await res.json()) as AuthTokensDto);
    return true;
  })().finally(() => (refreshing = null));
  return refreshing;
}

async function send(path: string, opts: RequestOptions): Promise<Response> {
  const headers: Record<string, string> = {};
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  return fetch(buildUrl(path, opts.query), {
    method: opts.method ?? 'GET',
    headers,
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
}

async function fetchWithAuth(path: string, opts: RequestOptions): Promise<Response> {
  let res = await send(path, opts);
  if (res.status === 401 && session.refreshToken() && !path.startsWith('/auth/')) {
    if (await refreshSession()) res = await send(path, opts);
    else onSessionExpired();
  }
  if (!res.ok) throw await toError(res);
  return res;
}

export async function http<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const res = await fetchWithAuth(path, opts);
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export async function httpBlob(path: string, query?: Query): Promise<Blob> {
  return (await fetchWithAuth(path, { query })).blob();
}

/** API ishlayaptimi (GitLab Pages'dagi statik demo uchun — server ulanmagan bo'lishi mumkin). */
export async function isApiReachable(): Promise<boolean> {
  try {
    const res = await fetch(buildUrl('/health'), { signal: AbortSignal.timeout(5000) });
    return res.ok;
  } catch {
    return false;
  }
}
