import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ErrorState, Screen } from '../components/ui';
import { loadApiUrl } from '../lib/env';
import { createQueryClient } from '../lib/query';
import { SessionProvider, useSession } from '../lib/session';
import { colors } from '../theme';

void SplashScreen.preventAutoHideAsync();

const apiConfig = loadApiUrl();

export default function RootLayout() {
  const [queryClient] = useState(createQueryClient);

  if (apiConfig.error !== null) {
    void SplashScreen.hideAsync();
    return (
      <Screen>
        <ErrorState message={apiConfig.error} />
      </Screen>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider apiUrl={apiConfig.url}>
        <StatusBar style="dark" />
        <RootNavigator />
      </SessionProvider>
    </QueryClientProvider>
  );
}

function RootNavigator() {
  const { status } = useSession();

  useEffect(() => {
    if (status !== 'loading') void SplashScreen.hideAsync();
  }, [status]);

  // 세션 확인 전에는 가드 결과가 확정되지 않아 화면을 그리지 않는다
  if (status === 'loading') return null;
  const signedIn = status === 'signedIn';

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.ink,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Protected guard={signedIn} redirectTo="/login">
        <Stack.Screen name="index" options={{ title: '바이트데이' }} />
        <Stack.Screen name="channels" options={{ title: '채널' }} />
        <Stack.Screen name="placement/[categoryId]" options={{ title: '시스템 진단' }} />
        <Stack.Screen name="lesson/[lessonId]" options={{ title: '오늘의 1 Byte' }} />
        <Stack.Screen name="review" options={{ title: '디버그 노트 복습' }} />
        <Stack.Screen name="debug-note" options={{ title: '디버그 노트' }} />
        <Stack.Screen name="reminder" options={{ title: '학습 알림' }} />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}
