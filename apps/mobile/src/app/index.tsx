import { LEVEL_LABELS, type TodayView } from '@byteday/shared';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Body, Button, Caption, Card, ErrorState, Heading, Loading, Notice } from '../components/ui';
import { errorMessage, queryKeys } from '../lib/query';
import { useApi, useSession } from '../lib/session';
import { colors, spacing } from '../theme';

export default function HomeScreen() {
  const api = useApi();
  const today = useQuery({ queryKey: queryKeys.today, queryFn: api.today });

  if (today.isPending) return <Loading />;
  if (today.isError) return <ErrorState message={errorMessage(today.error)} onRetry={() => today.refetch()} />;

  return (
    <SafeAreaView style={styles.screen} edges={['bottom', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={today.isRefetching} onRefresh={() => void today.refetch()} />}
      >
        <StatsCard data={today.data} />
        <TodayCard data={today.data} />
        <ReviewCard data={today.data} />
        <Menu />
      </ScrollView>
    </SafeAreaView>
  );
}

function StatsCard({ data }: { data: TodayView }) {
  const { stats } = data;
  return (
    <Card>
      <View style={styles.statsRow}>
        <Stat label="지식 용량" value={stats.tier} caption={`${stats.totalBytes} Byte`} />
        <Stat label="업타임" value={`${stats.currentUptime}일`} caption={`최장 ${stats.longestUptime}일`} />
      </View>
      {stats.nextTier && <Caption>{`${stats.nextTier.tier}까지 ${stats.nextTier.bytesToGo} Byte 남았어요`}</Caption>}
      {stats.uptimeAtRisk && (
        <Notice tone="warning">{`업타임 ${stats.currentUptime}일째가 끊기기 직전이에요. 1 Byte만 챙겨볼까요?`}</Notice>
      )}
    </Card>
  );
}

function Stat({ label, value, caption }: { label: string; value: string; caption: string }) {
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label} ${value}, ${caption}`}>
      <Caption>{label}</Caption>
      <Text style={styles.statValue}>{value}</Text>
      <Caption>{caption}</Caption>
    </View>
  );
}

function TodayCard({ data }: { data: TodayView }) {
  const router = useRouter();
  const { status, lesson, enrollment, stats } = data;

  return (
    <Card>
      <Heading>오늘의 1 Byte</Heading>
      {enrollment && (
        <Caption>{`${enrollment.category.name} · ${LEVEL_LABELS[enrollment.track.level]}`}</Caption>
      )}
      {stats.lessonDoneToday && <Notice tone="success">오늘의 1 Byte 저장 완료! 더 해도 좋아요.</Notice>}

      {status === 'NO_ENROLLMENT' && (
        <>
          <Body>먼저 공부할 채널을 골라 주세요.</Body>
          <Button label="채널 고르기" onPress={() => router.push('/channels')} />
        </>
      )}
      {status === 'READY' && lesson && (
        <>
          <Body>{lesson.title}</Body>
          <Caption>{lesson.unitTitle}</Caption>
          <Button
            label={stats.lessonDoneToday ? '다음 레슨 하기' : '5분 학습 시작'}
            onPress={() => router.push({ pathname: '/lesson/[lessonId]', params: { lessonId: lesson.id } })}
          />
        </>
      )}
      {status === 'TRACK_COMPLETED' && <Body>이 트랙을 모두 마쳤어요. 새 레슨이 곧 추가돼요.</Body>}
      {status === 'NO_CONTENT' && (
        <>
          <Body>이 채널의 레슨을 준비하고 있어요.</Body>
          <Button label="다른 채널 보기" variant="secondary" onPress={() => router.push('/channels')} />
        </>
      )}
    </Card>
  );
}

function ReviewCard({ data }: { data: TodayView }) {
  const router = useRouter();
  if (data.reviews.todayCount === 0) return null;
  return (
    <Card>
      <Heading>디버그 노트 복습</Heading>
      <Body>{`오늘 다시 볼 문제가 ${data.reviews.todayCount}개 있어요.`}</Body>
      <Button label="복습하기" variant="secondary" onPress={() => router.push('/review')} />
    </Card>
  );
}

function Menu() {
  const router = useRouter();
  const { signOut } = useSession();
  return (
    <View style={styles.menu}>
      <Button label="디버그 노트" variant="ghost" onPress={() => router.push('/debug-note')} />
      <Button label="채널 관리" variant="ghost" onPress={() => router.push('/channels')} />
      <Button label="학습 알림" variant="ghost" onPress={() => router.push('/reminder')} />
      <Button label="로그아웃" variant="ghost" onPress={() => void signOut()} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.lg },
  statsRow: { flexDirection: 'row', gap: spacing.lg },
  stat: { flex: 1, gap: spacing.xs },
  statValue: { fontSize: 28, fontWeight: '700', color: colors.primary },
  menu: { gap: spacing.xs },
});
