import type { TokenPair } from '@byteday/shared';

export interface TokenStore {
  load(): Promise<TokenPair | null>;
  save(tokens: TokenPair): Promise<void>;
  clear(): Promise<void>;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const NETWORK_ERROR = '네트워크 연결을 확인해 주세요.';
const GENERIC_ERROR = '잠시 후 다시 시도해 주세요.';
const MAX_MESSAGE_LENGTH = 120;

// 서버가 정한 4xx 안내 문구만 화면에 보여주고, 5xx·예상 밖 응답은 내부 정보가 섞이지 않게 일반 문구로 바꾼다
export function toUserMessage(status: number, body: unknown): string {
  if (status >= 500) return GENERIC_ERROR;
  const message = (body as { message?: unknown } | null)?.message;
  if (typeof message === 'string' && message.length > 0 && message.length <= MAX_MESSAGE_LENGTH) return message;
  return GENERIC_ERROR;
}

interface ApiClientOptions {
  baseUrl: string;
  tokenStore: TokenStore;
  fetch?: typeof fetch;
  timeoutMs?: number;
  onSessionExpired?: () => void;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  auth?: boolean;
}

export function createApiClient({ baseUrl, tokenStore, fetch: fetchImpl = fetch, timeoutMs = 15_000, onSessionExpired }: ApiClientOptions) {
  let tokens: TokenPair | null = null;
  let loaded = false;
  let refreshing: Promise<TokenPair | null> | null = null;

  async function currentTokens() {
    if (!loaded) {
      tokens = await tokenStore.load();
      loaded = true;
    }
    return tokens;
  }

  async function send(path: string, { method = 'GET', body, auth = true }: RequestOptions, accessToken?: string) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetchImpl(`${baseUrl}${path}`, {
        method,
        headers: {
          Accept: 'application/json',
          ...(body !== undefined && { 'Content-Type': 'application/json' }),
          ...(auth && accessToken && { Authorization: `Bearer ${accessToken}` }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: controller.signal,
      });
    } catch {
      throw new ApiError(0, NETWORK_ERROR);
    } finally {
      clearTimeout(timer);
    }
  }

  async function parse<T>(response: Response): Promise<T> {
    const text = await response.text();
    let data: unknown = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      throw new ApiError(response.status, GENERIC_ERROR);
    }
    if (!response.ok) throw new ApiError(response.status, toUserMessage(response.status, data));
    return data as T;
  }

  async function setTokens(next: TokenPair | null) {
    tokens = next;
    loaded = true;
    if (next) await tokenStore.save(next);
    else await tokenStore.clear();
  }

  // 리프레시 토큰은 한 번만 쓸 수 있어 동시에 401이 여러 개 와도 재발급은 한 번만 요청한다
  function refreshTokens(): Promise<TokenPair | null> {
    refreshing ??= (async () => {
      const refreshToken = (await currentTokens())?.refreshToken;
      if (!refreshToken) return null;
      const response = await send('/auth/refresh', { method: 'POST', body: { refreshToken }, auth: false });
      if (!response.ok) {
        await setTokens(null);
        return null;
      }
      const next = await parse<TokenPair>(response);
      await setTokens(next);
      return next;
    })().finally(() => {
      refreshing = null;
    });
    return refreshing;
  }

  async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    if (options.auth === false) return parse<T>(await send(path, options));

    const before = await currentTokens();
    let response = await send(path, options, before?.accessToken);
    if (response.status === 401 && before) {
      const renewed = before.accessToken !== tokens?.accessToken ? tokens : await refreshTokens();
      if (!renewed) {
        onSessionExpired?.();
        throw new ApiError(401, '로그인이 만료됐어요. 다시 로그인해 주세요.');
      }
      response = await send(path, options, renewed.accessToken);
    }
    return parse<T>(response);
  }

  return {
    request,
    setTokens,
    hasSession: async () => (await currentTokens()) !== null,
    async logout() {
      const refreshToken = (await currentTokens())?.refreshToken;
      await setTokens(null);
      if (refreshToken) {
        await send('/auth/logout', { method: 'POST', body: { refreshToken }, auth: false }).catch(() => undefined);
      }
    },
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
