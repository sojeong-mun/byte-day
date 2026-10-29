import type { ReviewListItem, ReviewStatus } from '@byteday/shared';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Mascot } from '../../components/mascot';
import { Badge, Button, ErrorState, Loading, Notice, Screen, Title } from '../../components/ui';
import { daysUntil } from '../../features/home/stats';
import { errorMessage, queryKeys } from '../../lib/query';
import { useApi } from '../../lib/session';
import { colors, font, fonts, hardShadow, radius, spacing } from '../../theme';

const FILTERS: { status: ReviewStatus; label: string }[] = [
  { status: 'ACTIVE', label: '복습 중' },
  { status: 'PATCHED', label: '패치 완료' },
];

export default function DebugNoteScreen() {
  const api = useApi();
  const [status, setStatus] = useState<ReviewStatus>('ACTIVE');
  const today = useQuery({ queryKey: queryKeys.today, queryFn: api.today });
  const list = useInfiniteQuery({
    queryKey: queryKeys.reviews(status),
    queryFn: ({ pageParam }) => api.reviews(status, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
  const items = list.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <Screen edges={['top', 'left', 'right']}>
      <Title>디버그 노트</Title>
      {today.data && <TodayReviews count={today.data.reviews.todayCount} />}

      <View style={styles.filters} accessibilityRole="tablist">
        {FILTERS.map((filter) => {
          const selected = status === filter.status;
          return (
            <Pressable
              key={filter.status}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => setStatus(filter.status)}
              style={[styles.filter, selected && styles.filterSelected]}
            >
              <Text style={[styles.filterText, selected && styles.filterTextSelected]}>{filter.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {list.isPending && <Loading />}
      {list.isError && !list.data && <ErrorState message={errorMessage(list.error)} onRetry={() => list.refetch()} />}
      {list.isSuccess && items.length === 0 && (
        <Text style={font.body}>{status === 'ACTIVE' ? '복습할 버그가 없어요. 깔끔해요!' : '아직 패치 완료한 버그가 없어요.'}</Text>
      )}
      <View style={styles.list}>
        {items.map((item) => (
          <NoteItem key={item.id} item={item} localDate={today.data?.localDate} />
        ))}
      </View>
      {list.isFetchNextPageError && <Notice tone="danger">{errorMessage(list.error)}</Notice>}
      {list.hasNextPage && (
        <Button label="더 보기" variant="secondary" onPress={() => void list.fetchNextPage()} loading={list.isFetchingNextPage} />
      )}
    </Screen>
  );
}

function TodayReviews({ count }: { count: number }) {
  const router = useRouter();
  return (
    <View style={[styles.hero, hardShadow]}>
      <Mascot mood="curious" size={64} style={styles.heroMascot} />
      <View style={styles.heroText}>
        <Text style={styles.heroTitle} accessibilityRole="header">
          {'오늘 복습할 버그 '}
          <Text style={styles.heroCount}>{count}</Text>
          {'개'}
        </Text>
        <Text style={font.caption}>{count > 0 ? '다시 맞히면 패치 완료로 바뀌어요' : '틀린 문제는 다음 날부터 여기에서 다시 만나요'}</Text>
      </View>
      {count > 0 && <Button label="복습 시작" onPress={() => router.push('/review')} />}
    </View>
  );
}

function NoteItem({ item, localDate }: { item: ReviewListItem; localDate?: string }) {
  const days = localDate ? daysUntil(localDate, item.dueDate) : null;
  return (
    <View style={styles.item}>
      <View style={styles.itemHeader}>
        <Text style={[font.small, styles.flex]} numberOfLines={1}>
          {item.lesson?.title ?? ''}
        </Text>
        {item.status === 'PATCHED' ? (
          <Badge tone="success">패치 완료</Badge>
        ) : days !== null && days <= 0 ? (
          <Badge tone="warning">오늘 복습</Badge>
        ) : (
          <Badge tone="neutral">{days === null ? item.dueDate : `${days}일 뒤`}</Badge>
        )}
      </View>
      <Text style={styles.prompt}>{item.prompt}</Text>
      {item.status === 'ACTIVE' && item.lapses > 0 && <Text style={font.small}>{`${item.lapses}번 다시 틀렸어요`}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: {
    gap: spacing.md,
    padding: 18,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.ink,
    backgroundColor: colors.primarySoft,
  },
  heroMascot: { position: 'absolute', right: 18, top: spacing.lg },
  heroText: { gap: 2, paddingRight: 92, minHeight: 64 },
  heroTitle: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 26, color: colors.ink },
  heroCount: { fontFamily: fonts.pixel, fontSize: 20, color: colors.primary },
  filters: { flexDirection: 'row', gap: spacing.sm },
  filter: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  filterSelected: { borderColor: colors.ink, backgroundColor: colors.ink },
  filterText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  filterTextSelected: { fontFamily: fonts.bold, color: colors.onPrimary },
  list: { gap: 10 },
  item: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    borderRadius: radius.option,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  itemHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  prompt: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24, color: colors.ink },
});
