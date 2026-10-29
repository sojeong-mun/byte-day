import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Mascot } from '../components/mascot';
import { Button, Caption, Notice } from '../components/ui';
import { DEV_LOGIN_ENABLED, GOOGLE_WEB_CLIENT_ID } from '../lib/env';
import { requestGoogleIdToken } from '../lib/google-auth';
import { errorMessage } from '../lib/query';
import { useApi, useSession } from '../lib/session';
import { colors, font, fonts, MIN_TOUCH, radius, spacing } from '../theme';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const deviceTimezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export default function LoginScreen() {
  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.hero}>
            <View style={styles.stage}>
              <View style={styles.shadow} />
              <Mascot size={192} style={styles.mascot} />
            </View>
            <View style={styles.titles}>
              <Text style={styles.brand} accessibilityRole="header" accessibilityLabel="바이트데이">
                ByteDay
              </Text>
              <Text style={styles.brandKo} importantForAccessibility="no">
                바이트데이
              </Text>
            </View>
            <Text style={styles.tagline}>{'하루 5분, IT 지식을\n1 Byte씩 저장해요'}</Text>
          </View>
          <View style={styles.actions}>
            {GOOGLE_WEB_CLIENT_ID && <GoogleLoginButton />}
            {DEV_LOGIN_ENABLED && <DevLoginForm />}
            {!GOOGLE_WEB_CLIENT_ID && !DEV_LOGIN_ENABLED && <Notice tone="info">로그인 기능을 준비하고 있어요.</Notice>}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function GoogleLoginButton() {
  const api = useApi();
  const { signIn } = useSession();

  const login = useMutation({
    mutationFn: async () => {
      const idToken = await requestGoogleIdToken();
      return idToken ? api.googleLogin({ idToken, timezone: deviceTimezone() }) : null;
    },
    onSuccess: async (tokens) => {
      if (tokens) await signIn(tokens);
    },
  });

  return (
    <View style={styles.form}>
      {login.isError && <Notice tone="danger">{errorMessage(login.error)}</Notice>}
      <Button label="구글로 시작하기" icon="logo-google" onPress={() => login.mutate()} loading={login.isPending} />
    </View>
  );
}

function DevLoginForm() {
  const api = useApi();
  const { signIn } = useSession();
  const [email, setEmail] = useState('');
  const valid = EMAIL.test(email.trim());

  const login = useMutation({
    mutationFn: () => api.devLogin({ email: email.trim().toLowerCase(), timezone: deviceTimezone() }),
    onSuccess: signIn,
  });

  return (
    <View style={styles.form}>
      <Notice tone="warning">개발용 로그인이에요. 운영 빌드에서는 보이지 않아요.</Notice>
      <Caption>이메일</Caption>
      <TextInput
        value={email}
        onChangeText={setEmail}
        placeholder="you@example.com"
        placeholderTextColor={colors.muted}
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        keyboardType="email-address"
        inputMode="email"
        maxLength={254}
        accessibilityLabel="이메일"
        style={styles.input}
        onSubmitEditing={() => valid && login.mutate()}
      />
      {login.isError && <Notice tone="danger">{errorMessage(login.error)}</Notice>}
      <Button label="개발용으로 시작하기" variant="secondary" onPress={() => login.mutate()} disabled={!valid} loading={login.isPending} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'space-between', paddingHorizontal: spacing.xl, paddingBottom: 36 },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 28, paddingVertical: spacing.xxxl },
  stage: { width: 240, height: 224, alignItems: 'center', justifyContent: 'flex-end' },
  shadow: {
    position: 'absolute',
    left: 36,
    right: 36,
    bottom: 6,
    height: 20,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
  },
  mascot: { marginBottom: 18 },
  titles: { alignItems: 'center', gap: 2 },
  brand: { fontFamily: fonts.pixel, fontSize: 40, lineHeight: 44, color: colors.primary },
  brandKo: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24, color: colors.muted },
  tagline: { ...font.title, lineHeight: 30, textAlign: 'center' },
  actions: { gap: spacing.lg },
  form: { gap: spacing.md },
  input: {
    ...font.body,
    minHeight: MIN_TOUCH,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
  },
});
