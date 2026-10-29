import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { Body, Button, Caption, Notice, Screen, Title } from '../components/ui';
import { DEV_LOGIN_ENABLED, GOOGLE_WEB_CLIENT_ID } from '../lib/env';
import { requestGoogleIdToken } from '../lib/google-auth';
import { errorMessage } from '../lib/query';
import { useApi, useSession } from '../lib/session';
import { colors, font, MIN_TOUCH, radius, spacing } from '../theme';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen() {
  return (
    <Screen>
      <View style={styles.hero}>
        <Title>바이트데이</Title>
        <Body>하루 5분, 오늘의 1 Byte로 IT 지식을 쌓아요.</Body>
      </View>
      {GOOGLE_WEB_CLIENT_ID && <GoogleLoginButton />}
      {DEV_LOGIN_ENABLED && <DevLoginForm />}
      {!GOOGLE_WEB_CLIENT_ID && !DEV_LOGIN_ENABLED && <Notice tone="info">로그인 기능을 준비하고 있어요.</Notice>}
    </Screen>
  );
}

const deviceTimezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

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
      <Button label="구글로 시작하기" onPress={() => login.mutate()} loading={login.isPending} />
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
      <Button label="시작하기" onPress={() => login.mutate()} disabled={!valid} loading={login.isPending} />
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { gap: spacing.sm, paddingTop: spacing.xxl },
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
