import { LEVEL_LABELS, type TodayView } from '@byteday/shared';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Mascot, type MascotMood } from '../../components/mascot';
import { BlockProgress, Body, Button, Card, Chip, ErrorState, Heading, Icon, Loading, Notice } from '../../components/ui';
import { capacityFilled, formatLocalDate, weekDays } from '../../features/home/stats';
import { errorMessage, queryKeys } from '../../lib/query';
import { useApi } from '../../lib/session';
import { colors, font, fonts, radius, spacing } from '../../theme';

export default function HomeScreen() {
  const api = useApi();
  const today = useQuery({ queryKey: queryKeys.today, queryFn: api.today });

  if (today.isPending) return <Loading />;
  if (today.isError) return <ErrorState message={errorMessage(today.error)} onRetry={() => today.refetch()} />;

  const { data } = today;
  const { stats } = data;
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={today.isRefetching} onRefresh={() => void today.refetch()} />}
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={font.caption}>{formatLocalDate(data.localDate)}</Text>
            <Text style={font.display} accessibilityRole="header">
              오늘의 1 Byte
            </Text>
          </View>
          <View style={styles.uptimePill} accessible accessibilityLabel={`업타임 ${stats.currentUptime}일`}>
            <Icon name="time-outline" size={18} color={colors.primary} />
            <Text style={styles.pillNumber}>{stats.currentUptime}</Text>
            <Text style={styles.pillUnit}>일</Text>
          </View>
        </View>

        {stats.uptimeAtRisk && (
          <Notice tone="warning">{`업타임 ${stats.currentUptime}일째가 끊기기 직전이에요. 1 Byte만 챙겨볼까요?`}</Notice>
        )}
        <TodayCard data={data} />
        <View style={styles.statsRow}>
          <CapacityCard data={data} />
          <UptimeCard data={data} />
        </View>
        <ReviewRow data={data} />
      </ScrollView>
    </SafeAreaView>
  );
}

function TodayCard({ data }: { data: TodayView }) {
  const router = useRouter();
  const { status, lesson, enrollment, stats } = data;
  const mood: MascotMood = stats.lessonDoneToday ? 'happy' : stats.uptimeAtRisk ? 'sleepy' : 'base';

  return (
    <Card hero style={styles.todayCard}>
      <Mascot mood={mood} size={80} style={styles.todayMascot} />
      {enrollment && <Chip>{`${enrollment.category.name} · ${LEVEL_LABELS[enrollment.track.level]}`}</Chip>}

      {status === 'NO_ENROLLMENT' && (
        <>
          <Heading>공부할 채널을 골라 주세요</Heading>
          <Body>시스템 진단으로 나에게 맞는 레벨부터 시작해요.</Body>
          <Button label="채널 고르기" onPress={() => router.navigate('/channels')} />
        </>
      )}
      {status === 'READY' && lesson && (
        <>
          <View style={styles.lessonTitle}>
            <Heading>{lesson.title}</Heading>
            <Text style={font.caption}>{lesson.unitTitle}</Text>
          </View>
          <View style={styles.meta}>
            <Icon name="time-outline" size={16} color={colors.muted} />
            <Text style={font.caption}>약 5분</Text>
          </View>
          {stats.lessonDoneToday && <Notice tone="success">오늘의 1 Byte 저장 완료! 더 해도 좋아요.</Notice>}
          <Button
            label={stats.lessonDoneToday ? '다음 레슨 하기' : '5분 학습 시작'}
            onPress={() => router.push({ pathname: '/lesson/[lessonId]', params: { lessonId: lesson.id } })}
          />
        </>
      )}
      {status === 'TRACK_COMPLETED' && (
        <>
          <Heading>이 트랙을 모두 마쳤어요</Heading>
          <Body>새 레슨이 곧 추가돼요. 다른 채널도 둘러볼까요?</Body>
          <Button label="채널 보기" variant="secondary" onPress={() => router.navigate('/channels')} />
        </>
      )}
      {status === 'NO_CONTENT' && (
        <>
          <Heading>레슨을 준비하고 있어요</Heading>
          <Body>이 채널의 레슨이 곧 추가돼요.</Body>
          <Button label="다른 채널 보기" variant="secondary" onPress={() => router.navigate('/channels')} />
        </>
      )}
    </Card>
  );
}

function CapacityCard({ data }: { data: TodayView }) {
  const { stats } = data;
  const caption = stats.nextTier ? `${stats.nextTier.tier}까지 ${stats.nextTier.bytesToGo} Byte` : `${stats.totalBytes} Byte`;
  return (
    <View style={styles.statCard} accessible accessibilityLabel={`지식 용량 ${stats.tier}, ${caption}`}>
      <Text style={font.caption}>지식 용량</Text>
      <Text style={font.pixelNumber}>{stats.tier}</Text>
      <BlockProgress total={10} filled={capacityFilled(stats)} />
      <Text style={styles.statCaption}>{caption}</Text>
    </View>
  );
}

function UptimeCard({ data }: { data: TodayView }) {
  const { stats } = data;
  return (
    <View
      style={styles.statCard}
      accessible
      accessibilityLabel={`업타임 ${stats.currentUptime}일, 최장 ${stats.longestUptime}일`}
    >
      <Text style={font.caption}>업타임</Text>
      <View style={styles.uptimeValue}>
        <Text style={font.pixelNumber}>{stats.currentUptime}</Text>
        <Text style={styles.uptimeUnit}>일</Text>
      </View>
      <View style={styles.week}>
        {weekDays(data.localDate, stats).map((day) => (
          <View key={day.label} style={styles.weekDay}>
            <View style={[styles.weekCell, weekCellStyles[day.state]]} />
            <Text style={styles.weekLabel}>{day.label}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.statCaption}>{`최장 ${stats.longestUptime}일`}</Text>
    </View>
  );
}

function ReviewRow({ data }: { data: TodayView }) {
  const router = useRouter();
  if (data.reviews.todayCount === 0) return null;
  return (
    <View style={styles.reviewRow}>
      <View style={styles.reviewIcon}>
        <Icon name="bug-outline" size={24} color={colors.primary} />
      </View>
      <View style={styles.reviewText}>
        <Text style={font.heading}>디버그 노트 복습</Text>
        <Text style={font.caption}>{`오늘 다시 볼 문제 ${data.reviews.todayCount}개`}</Text>
      </View>
      <Button label="복습하기" variant="secondary" onPress={() => router.push('/review')} />
    </View>
  );
}

const weekCellStyles = StyleSheet.create({
  done: { backgroundColor: colors.primary },
  today: { backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.primary },
  empty: { backgroundColor: colors.primarySoft },
});

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: spacing.xl, paddingVertical: spacing.xxl, gap: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: spacing.md },
  headerText: { flexShrink: 1, gap: 2 },
  uptimePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillNumber: { fontFamily: fonts.pixel, fontSize: 18, color: colors.primary },
  pillUnit: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  todayCard: { marginTop: 28 },
  todayMascot: { position: 'absolute', top: -50, right: spacing.lg },
  lessonTitle: { gap: spacing.xs },
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  statsRow: { flexDirection: 'row', gap: spacing.md },
  statCard: {
    flex: 1,
    gap: 6,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  statCaption: { ...font.small, fontFamily: fonts.regular },
  uptimeValue: { flexDirection: 'row', alignItems: 'baseline', gap: 2 },
  uptimeUnit: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  week: { flexDirection: 'row', gap: 3 },
  weekDay: { flex: 1, alignItems: 'center', gap: 2 },
  weekCell: { alignSelf: 'stretch', height: 10, borderRadius: 2 },
  weekLabel: { fontFamily: fonts.regular, fontSize: 10, lineHeight: 12, color: colors.muted },
  reviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  reviewIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  reviewText: { flex: 1, gap: 2 },
});
