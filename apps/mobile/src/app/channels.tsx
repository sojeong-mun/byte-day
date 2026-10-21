import { LEVEL_LABELS, type CategoryView, type EnrollmentView } from '@byteday/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Body, Button, Caption, Card, ErrorState, Heading, Loading, Notice, Screen } from '../components/ui';
import { errorMessage, queryKeys } from '../lib/query';
import { useApi } from '../lib/session';
import { colors, radius, spacing } from '../theme';

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

export default function ChannelsScreen() {
  const api = useApi();
  const categories = useQuery({ queryKey: queryKeys.categories, queryFn: api.categories });
  const enrollments = useQuery({ queryKey: queryKeys.enrollments, queryFn: api.enrollments });

  if (categories.isPending || enrollments.isPending) return <Loading />;
  if (categories.isError || enrollments.isError) {
    return (
      <ErrorState
        message={errorMessage(categories.error ?? enrollments.error)}
        onRetry={() => {
          void categories.refetch();
          void enrollments.refetch();
        }}
      />
    );
  }

  return (
    <Screen>
      <Caption>여러 채널을 함께 공부할 수 있어요. 오늘의 1 Byte는 대표 채널에서 나와요.</Caption>
      {categories.data.map((category) => (
        <ChannelCard
          key={category.id}
          category={category}
          enrollment={enrollments.data.find((item) => item.category.id === category.id)}
        />
      ))}
    </Screen>
  );
}

function ChannelCard({ category, enrollment }: { category: CategoryView; enrollment?: EnrollmentView }) {
  const api = useApi();
  const router = useRouter();
  const queryClient = useQueryClient();
  const lessonCount = category.tracks.reduce((sum, track) => sum + track.lessonCount, 0);

  const setPrimary = useMutation({
    mutationFn: () => api.setPrimary(enrollment!.id),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.enrollments }),
        queryClient.invalidateQueries({ queryKey: queryKeys.today }),
      ]),
  });

  return (
    <Card>
      <View style={styles.titleRow}>
        <View style={[styles.dot, { backgroundColor: HEX_COLOR.test(category.color) ? category.color : colors.border }]} importantForAccessibility="no" />
        <Heading>{category.name}</Heading>
      </View>
      {enrollment ? (
        <Caption>{`${LEVEL_LABELS[enrollment.track.level]} 트랙 공부 중${enrollment.isPrimary ? ' · 대표 채널' : ''}`}</Caption>
      ) : (
        <Caption>{lessonCount > 0 ? `레슨 ${lessonCount}개` : '레슨 준비 중'}</Caption>
      )}
      {setPrimary.isError && <Notice tone="danger">{errorMessage(setPrimary.error)}</Notice>}
      {!enrollment && (
        <Button
          label="시스템 진단 시작"
          onPress={() => router.push({ pathname: '/placement/[categoryId]', params: { categoryId: category.id } })}
        />
      )}
      {enrollment && !enrollment.isPrimary && (
        <Button label="대표 채널로 설정" variant="secondary" onPress={() => setPrimary.mutate()} loading={setPrimary.isPending} />
      )}
      {enrollment && (
        <Body>
          {enrollment.isPrimary ? '오늘의 1 Byte가 이 채널에서 나와요.' : '대표로 바꾸면 이 채널에서 오늘의 1 Byte가 나와요.'}
        </Body>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: { width: 12, height: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border },
});
