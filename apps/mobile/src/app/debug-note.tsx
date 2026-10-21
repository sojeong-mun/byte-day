import type { ReviewStatus } from '@byteday/shared';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Body, Button, Caption, Card, ErrorState, Loading, Notice, Screen } from '../components/ui';
import { errorMessage, queryKeys } from '../lib/query';
import { useApi } from '../lib/session';
import { spacing } from '../theme';

const TABS: { status: ReviewStatus; label: string }[] = [
  { status: 'ACTIVE', label: '복습 중' },
  { status: 'PATCHED', label: '패치 완료' },
];

export default function DebugNoteScreen() {
  const api = useApi();
  const [status, setStatus] = useState<ReviewStatus>('ACTIVE');
  const list = useInfiniteQuery({
    queryKey: queryKeys.reviews(status),
    queryFn: ({ pageParam }) => api.reviews(status, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
  const items = list.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <Screen>
      <View style={styles.tabs} accessibilityRole="tablist">
        {TABS.map((tab) => (
          <View key={tab.status} style={styles.tab}>
            <Button label={tab.label} variant={status === tab.status ? 'primary' : 'secondary'} onPress={() => setStatus(tab.status)} />
          </View>
        ))}
      </View>
      {list.isPending && <Loading />}
      {list.isError && !list.data && <ErrorState message={errorMessage(list.error)} onRetry={() => list.refetch()} />}
      {list.isSuccess && items.length === 0 && (
        <Body>{status === 'ACTIVE' ? '복습할 버그가 없어요. 깔끔해요!' : '아직 패치 완료한 버그가 없어요.'}</Body>
      )}
      {items.map((item) => (
        <Card key={item.id}>
          <Body>{item.prompt}</Body>
          {item.lesson && <Caption>{item.lesson.title}</Caption>}
          {item.status === 'ACTIVE' && <Caption>{`다음 복습일 ${item.dueDate}${item.lapses > 0 ? ` · ${item.lapses}번 다시 틀림` : ''}`}</Caption>}
        </Card>
      ))}
      {list.isFetchNextPageError && <Notice tone="danger">{errorMessage(list.error)}</Notice>}
      {list.hasNextPage && (
        <Button label="더 보기" variant="secondary" onPress={() => void list.fetchNextPage()} loading={list.isFetchingNextPage} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: spacing.sm },
  tab: { flex: 1 },
});
