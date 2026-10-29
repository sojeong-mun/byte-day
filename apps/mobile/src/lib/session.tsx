import type { TokenPair } from '@byteday/shared';
import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { createApi, type Api } from './api';
import { createApiClient } from './api-client';
import { signOutGoogle } from './google-auth';
import { currentPushToken } from './push';
import { secureTokenStore } from './secure-token-store';

type SessionStatus = 'loading' | 'signedIn' | 'signedOut';

interface SessionValue {
  status: SessionStatus;
  api: Api;
  signIn: (tokens: TokenPair) => Promise<void>;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ apiUrl, children }: { apiUrl: string; children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<SessionStatus>('loading');

  // 계정이 바뀌어도 이전 사용자의 학습 데이터가 화면에 남지 않도록 세션이 끝나면 캐시를 비운다
  const endSession = useCallback(() => {
    queryClient.clear();
    setStatus('signedOut');
  }, [queryClient]);

  const client = useMemo(
    () => createApiClient({ baseUrl: apiUrl, tokenStore: secureTokenStore, onSessionExpired: endSession }),
    [apiUrl, endSession],
  );
  const api = useMemo(() => createApi(client), [client]);

  useEffect(() => {
    client
      .hasSession()
      .then((signedIn) => setStatus(signedIn ? 'signedIn' : 'signedOut'))
      .catch(() => setStatus('signedOut'));
  }, [client]);

  const value = useMemo<SessionValue>(
    () => ({
      status,
      api,
      signIn: async (tokens) => {
        queryClient.clear();
        await client.setTokens(tokens);
        setStatus('signedIn');
      },
      signOut: async () => {
        // 로그아웃한 기기로 학습 알림이 가지 않도록 토큰을 먼저 지운다. 실패해도 로그아웃은 계속한다
        const pushToken = await currentPushToken();
        if (pushToken) await api.deletePushToken(pushToken).catch(() => undefined);
        await client.logout();
        await signOutGoogle();
        endSession();
      },
    }),
    [status, api, client, queryClient, endSession],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error('SessionProvider 안에서만 useSession을 쓸 수 있어요.');
  return value;
}

export const useApi = () => useSession().api;
