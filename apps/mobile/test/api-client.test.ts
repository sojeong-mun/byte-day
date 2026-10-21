import type { TokenPair } from '@byteday/shared';
import { describe, expect, it, vi } from 'vitest';
import { ApiError, createApiClient, toUserMessage, type TokenStore } from '../src/lib/api-client';

const pair = (n: number): TokenPair => ({ accessToken: `access-${n}`, refreshToken: `refresh-${n}`, expiresIn: 900 });

function memoryStore(initial: TokenPair | null): TokenStore & { value: TokenPair | null } {
  return {
    value: initial,
    async load() {
      return this.value;
    },
    async save(tokens) {
      this.value = tokens;
    },
    async clear() {
      this.value = null;
    },
  };
}

const json = (status: number, body: unknown) =>
  new Response(body === undefined ? '' : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('createApiClient', () => {
  it('저장된 액세스 토큰을 Authorization 헤더로 보낸다', async () => {
    const fetch = vi.fn(async () => json(200, { ok: true }));
    const client = createApiClient({ baseUrl: 'https://api.test/v1', tokenStore: memoryStore(pair(1)), fetch });
    await client.request('/me');

    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.test/v1/me');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer access-1');
  });

  it('인증이 필요 없는 요청에는 토큰을 붙이지 않는다', async () => {
    const fetch = vi.fn(async () => json(200, pair(2)));
    const client = createApiClient({ baseUrl: 'https://api.test/v1', tokenStore: memoryStore(pair(1)), fetch });
    await client.request('/auth/dev-login', { method: 'POST', body: {}, auth: false });

    const [, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>).Authorization).toBeUndefined();
  });

  it('동시에 401이 여러 번 와도 토큰 재발급은 한 번만 요청한다', async () => {
    const store = memoryStore(pair(1));
    let refreshCalls = 0;
    const fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/auth/refresh')) {
        refreshCalls++;
        await new Promise((resolve) => setTimeout(resolve, 10));
        return json(200, pair(2));
      }
      const auth = (init?.headers as Record<string, string>).Authorization;
      return auth === 'Bearer access-2' ? json(200, { ok: true }) : json(401, { message: '만료' });
    });
    const client = createApiClient({ baseUrl: 'https://api.test/v1', tokenStore: store, fetch });

    await Promise.all([client.request('/me'), client.request('/today'), client.request('/categories')]);
    expect(refreshCalls).toBe(1);
    expect(store.value).toEqual(pair(2));
  });

  it('재발급이 실패하면 토큰을 지우고 세션 만료를 알린다', async () => {
    const store = memoryStore(pair(1));
    const onSessionExpired = vi.fn();
    const fetch = vi.fn(async () => json(401, { message: '다시 로그인해 주세요.' }));
    const client = createApiClient({ baseUrl: 'https://api.test/v1', tokenStore: store, fetch, onSessionExpired });

    await expect(client.request('/me')).rejects.toMatchObject({ status: 401 });
    expect(store.value).toBeNull();
    expect(onSessionExpired).toHaveBeenCalledOnce();
  });

  it('네트워크 오류는 사용자용 문구로 바꾼다', async () => {
    const fetch = vi.fn(async () => {
      throw new TypeError('Network request failed');
    });
    const client = createApiClient({ baseUrl: 'https://api.test/v1', tokenStore: memoryStore(null), fetch });
    await expect(client.request('/me')).rejects.toEqual(new ApiError(0, '네트워크 연결을 확인해 주세요.'));
  });

  it('응답이 없으면 제한 시간 후 요청을 중단한다', async () => {
    const fetch = vi.fn(
      (_url: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => init?.signal?.addEventListener('abort', () => reject(new Error('aborted')))),
    );
    const client = createApiClient({ baseUrl: 'https://api.test/v1', tokenStore: memoryStore(null), fetch, timeoutMs: 20 });
    await expect(client.request('/me')).rejects.toMatchObject({ status: 0 });
  });

  it('로그아웃하면 로컬 토큰을 먼저 지우고 서버에 폐기를 요청한다', async () => {
    const store = memoryStore(pair(1));
    const fetch = vi.fn(async () => json(204, undefined));
    const client = createApiClient({ baseUrl: 'https://api.test/v1', tokenStore: store, fetch });
    await client.logout();

    expect(store.value).toBeNull();
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.test/v1/auth/logout');
    expect(JSON.parse(init.body as string)).toEqual({ refreshToken: 'refresh-1' });
  });
});

describe('toUserMessage', () => {
  it('서버 오류는 내부 내용을 숨긴다', () => {
    expect(toUserMessage(500, { message: 'PrismaClientKnownRequestError: ...' })).toBe('잠시 후 다시 시도해 주세요.');
  });

  it('4xx 안내 문구는 그대로, 비정상적인 값은 일반 문구로', () => {
    expect(toUserMessage(409, { message: '지금은 복습할 차례가 아니에요.' })).toBe('지금은 복습할 차례가 아니에요.');
    expect(toUserMessage(400, { message: ['a', 'b'] })).toBe('잠시 후 다시 시도해 주세요.');
    expect(toUserMessage(400, { message: 'x'.repeat(500) })).toBe('잠시 후 다시 시도해 주세요.');
  });
});
