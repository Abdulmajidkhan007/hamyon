import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, http, session } from '@/lib/http';

const json = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('http client', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    session.setTokens({ accessToken: 'old', refreshToken: 'r1'.padEnd(30, 'x'), expiresIn: 900 });
  });
  afterEach(() => {
    fetchMock.mockReset();
    session.clear();
    vi.unstubAllGlobals();
  });

  it('refreshes once for concurrent 401s and retries with the new token', async () => {
    fetchMock.mockImplementation((url, init) => {
      const auth = (init?.headers as Record<string, string> | undefined)?.Authorization;
      if (String(url).endsWith('/auth/refresh')) {
        return Promise.resolve(json(200, { accessToken: 'new', refreshToken: 'r2'.padEnd(30, 'x'), expiresIn: 900 }));
      }
      return Promise.resolve(auth === 'Bearer new' ? json(200, { ok: true }) : json(401, { code: 'invalid_token', message: '' }));
    });

    const results = await Promise.all([http('/me'), http('/accounts')]);

    expect(results).toEqual([{ ok: true }, { ok: true }]);
    expect(fetchMock.mock.calls.filter(([u]) => String(u).endsWith('/auth/refresh'))).toHaveLength(1);
    expect(session.refreshToken()).toMatch(/^r2/);
  });

  it('signals session expiry when refresh fails', async () => {
    const expired = vi.fn();
    session.onExpired(expired);
    fetchMock.mockImplementation(() => Promise.resolve(json(401, { code: 'invalid_refresh_token', message: '' })));

    await expect(http('/me')).rejects.toBeInstanceOf(ApiError);
    expect(expired).toHaveBeenCalledOnce();
    expect(session.refreshToken()).toBeNull();
  });

  it('maps error bodies to ApiError', async () => {
    fetchMock.mockResolvedValue(json(400, { code: 'validation_failed', message: 'bad', fieldErrors: { amount: ['x'] } }));
    const err = await http('/transactions', { method: 'POST', body: {} }).catch((e: unknown) => e);
    expect(err).toMatchObject({ status: 400, code: 'validation_failed', fieldErrors: { amount: ['x'] } });
  });
});
