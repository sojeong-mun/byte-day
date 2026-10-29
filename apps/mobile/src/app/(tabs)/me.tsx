import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Mascot } from '../../components/mascot';
import { Button, ErrorState, Icon, Loading, Screen, Title, type IconName } from '../../components/ui';
import { errorMessage, queryKeys } from '../../lib/query';
import { useApi, useSession } from '../../lib/session';
import { colors, font, fonts, radius, spacing } from '../../theme';

export default function MeScreen() {
  const api = useApi();
  const router = useRouter();
  const { signOut } = useSession();
  const me = useQuery({ queryKey: queryKeys.me, queryFn: api.me });

  if (me.isPending) return <Loading />;
  if (me.isError) return <ErrorState message={errorMessage(me.error)} onRetry={() => me.refetch()} />;

  const { data } = me;
  return (
    <Screen edges={['top', 'left', 'right']}>
      <Title>내 정보</Title>
      <View style={styles.profile}>
        <Mascot size={64} />
        <View style={styles.profileText}>
          <Text style={font.title}>{data.displayName ?? '이름 없음'}</Text>
          <Text style={font.caption}>{data.email}</Text>
        </View>
      </View>

      <View style={styles.stats}>
        <Stat label="지식 용량" value={data.stats.tier} caption={`${data.stats.totalBytes} Byte`} />
        <Stat label="최장 업타임" value={String(data.stats.longestUptime)} caption="일" />
        <Stat label="복습 중" value={String(data.activeReviewCount)} caption="버그" />
      </View>

      <View style={styles.menu}>
        <MenuRow
          icon="notifications-outline"
          label="학습 알림"
          value={data.reminderTime ?? '꺼짐'}
          onPress={() => router.push('/reminder')}
        />
      </View>
      <Button label="로그아웃" variant="ghost" icon="log-out-outline" onPress={() => void signOut()} />
    </Screen>
  );
}

function Stat({ label, value, caption }: { label: string; value: string; caption: string }) {
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label} ${value} ${caption}`}>
      <Text style={font.small}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={font.small}>{caption}</Text>
    </View>
  );
}

function MenuRow({ icon, label, value, onPress }: { icon: IconName; label: string; value: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${value}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Icon name={icon} size={22} color={colors.primary} />
      <Text style={[font.heading, styles.flex]}>{label}</Text>
      <Text style={font.caption}>{value}</Text>
      <Icon name="chevron-forward" size={18} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  profile: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  profileText: { flex: 1, gap: 2 },
  stats: { flexDirection: 'row', gap: spacing.sm },
  stat: {
    flex: 1,
    gap: 2,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  statValue: { fontFamily: fonts.pixel, fontSize: 24, lineHeight: 30, color: colors.primary },
  menu: { borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 56, paddingHorizontal: spacing.lg },
  pressed: { backgroundColor: colors.code },
});
