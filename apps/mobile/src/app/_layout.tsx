import { IBMPlexSansKR_400Regular } from '@expo-google-fonts/ibm-plex-sans-kr/400Regular';
import { IBMPlexSansKR_600SemiBold } from '@expo-google-fonts/ibm-plex-sans-kr/600SemiBold';
import { IBMPlexSansKR_700Bold } from '@expo-google-fonts/ibm-plex-sans-kr/700Bold';
import { JetBrainsMono_700Bold } from '@expo-google-fonts/jetbrains-mono/700Bold';
import { PixelifySans_700Bold } from '@expo-google-fonts/pixelify-sans/700Bold';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ErrorState, Screen } from '../components/ui';
import { loadApiUrl } from '../lib/env';
import { createQueryClient } from '../lib/query';
import { SessionProvider, useSession } from '../lib/session';
import { colors, fonts } from '../theme';

void SplashScreen.preventAutoHideAsync();

const apiConfig = loadApiUrl();

export default function RootLayout() {
  const [queryClient] = useState(createQueryClient);
  // 굵기별로 필요한 파일만 불러온다. 패키지 루트에서 가져오면 모든 굵기가 앱에 들어간다
  const [fontsLoaded, fontError] = useFonts({
    IBMPlexSansKR_400Regular,
    IBMPlexSansKR_600SemiBold,
    IBMPlexSansKR_700Bold,
    PixelifySans_700Bold,
    JetBrainsMono_700Bold,
  });

  // 폰트를 못 불러와도 시스템 글꼴로 계속 쓸 수 있게 한다
  if (!fontsLoaded && !fontError) return null;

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
        headerTitleStyle: { fontFamily: fonts.bold, fontSize: 18 },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Protected guard={signedIn} redirectTo="/login">
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="placement/[categoryId]" options={{ headerShown: false }} />
        <Stack.Screen name="lesson/[lessonId]" options={{ headerShown: false }} />
        <Stack.Screen name="review" options={{ headerShown: false }} />
        <Stack.Screen name="reminder" options={{ title: '학습 알림' }} />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}
