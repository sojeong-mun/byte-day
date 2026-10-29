import { LEVEL_LABELS, type CategoryView, type EnrollmentView } from '@byteday/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Mascot } from '../../components/mascot';
import { Button, Caption, ErrorState, Icon, Loading, Notice, Screen, Title, type IconName } from '../../components/ui';
import { errorMessage, queryKeys } from '../../lib/query';
import { useApi } from '../../lib/session';
import { colors, font, fonts, radius, spacing } from '../../theme';

const CHANNEL_META: Record<string, { icon: IconName; description: string }> = {
  dev: { icon: 'code-slash-outline', description: '코드와 웹의 기본' },
  data: { icon: 'server-outline', description: 'SQL과 분석 기초' },
  ai: { icon: 'sparkles-outline', description: '모델과 프롬프트 이해' },
  security: { icon: 'shield-checkmark-outline', description: '공격 원리와 방어' },
  infra: { icon: 'hardware-chip-outline', description: '서버와 네트워크' },
  cloud: { icon: 'cloud-outline', description: '배포와 클라우드 서비스' },
};
const FALLBACK_META = { icon: 'grid-outline' as IconName, description: '' };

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
  return <ChannelPicker categories={categories.data} enrollments={enrollments.data} />;
}

function ChannelPicker({ categories, enrollments }: { categories: CategoryView[]; enrollments: EnrollmentView[] }) {
  const primary = enrollments.find((item) => item.isPrimary);
  const [selectedId, setSelectedId] = useState(primary?.category.id ?? categories[0]?.id);
  const selected = categories.find((category) => category.id === selectedId);
  const enrollmentOf = (categoryId: string) => enrollments.find((item) => item.category.id === categoryId);

  return (
    <Screen
      edges={['top', 'left', 'right']}
      footerSurface
      footer={selected && <SelectionFooter category={selected} enrollment={enrollmentOf(selected.id)} />}
    >
      <View style={styles.intro}>
        <Title>{enrollments.length ? '채널' : '어떤 채널부터 시작할까요?'}</Title>
        <Caption>여러 채널을 함께 공부할 수 있어요. 오늘의 1 Byte는 대표 채널에서 나와요.</Caption>
      </View>
      <View style={styles.grid} accessibilityRole="radiogroup">
        {categories.map((category) => (
          <ChannelTile
            key={category.id}
            category={category}
            enrollment={enrollmentOf(category.id)}
            selected={category.id === selectedId}
            onPress={() => setSelectedId(category.id)}
          />
        ))}
      </View>
    </Screen>
  );
}

function ChannelTile({
  category,
  enrollment,
  selected,
  onPress,
}: {
  category: CategoryView;
  enrollment?: EnrollmentView;
  selected: boolean;
  onPress: () => void;
}) {
  const meta = CHANNEL_META[category.slug] ?? FALLBACK_META;
  const status = enrollment
    ? `${LEVEL_LABELS[enrollment.track.level]} 공부 중${enrollment.isPrimary ? ' · 대표' : ''}`
    : meta.description;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`${category.name}, ${status}`}
      onPress={onPress}
      style={[styles.tile, selected && styles.tileSelected]}
    >
      <View style={[styles.tileIcon, selected && styles.tileIconSelected]}>
        <Icon name={meta.icon} size={22} color={selected ? colors.onPrimary : colors.primary} />
      </View>
      <View style={styles.tileText}>
        <Text style={styles.tileName}>{category.name}</Text>
        <Text style={[font.caption, enrollment && styles.enrolled]}>{status}</Text>
      </View>
      {selected && (
        <View style={styles.check}>
          <Icon name="checkmark" size={16} color={colors.onPrimary} />
        </View>
      )}
    </Pressable>
  );
}

function SelectionFooter({ category, enrollment }: { category: CategoryView; enrollment?: EnrollmentView }) {
  const api = useApi();
  const router = useRouter();
  const queryClient = useQueryClient();

  const setPrimary = useMutation({
    mutationFn: () => api.setPrimary(enrollment!.id),
    onSuccess: () =>
      Promise.all(
        [queryKeys.enrollments, queryKeys.today].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
      ),
  });

  const message = !enrollment
    ? ' 시스템 진단으로 나에게 맞는 레벨을 찾아드릴게요.'
    : enrollment.isPrimary
      ? ' 채널에서 오늘의 1 Byte가 나와요.'
      : ' 채널을 대표로 바꾸면 오늘의 1 Byte가 여기서 나와요.';

  return (
    <>
      <View style={styles.footerRow}>
        <Mascot mood="curious" size={64} />
        <Text style={[styles.footerText]}>
          <Text style={styles.footerStrong}>{category.name}</Text>
          {message}
        </Text>
      </View>
      {setPrimary.isError && <Notice tone="danger">{errorMessage(setPrimary.error)}</Notice>}
      {!enrollment && (
        <Button
          label="시스템 진단 시작"
          onPress={() => router.push({ pathname: '/placement/[categoryId]', params: { categoryId: category.id } })}
        />
      )}
      {enrollment && !enrollment.isPrimary && (
        <Button label="대표 채널로 설정" onPress={() => setPrimary.mutate()} loading={setPrimary.isPending} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  intro: { gap: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  tile: {
    flexBasis: '47%',
    flexGrow: 1,
    minHeight: 128,
    gap: 10,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  tileSelected: { borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.primarySoft },
  tileIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.code,
  },
  tileIconSelected: { backgroundColor: colors.primary },
  tileText: { gap: 2 },
  tileName: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 24, color: colors.ink },
  enrolled: { color: colors.primary, fontFamily: fonts.semibold },
  check: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    width: 24,
    height: 24,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  footerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  footerText: { ...font.bodyStrong, fontFamily: fonts.regular, flex: 1 },
  footerStrong: { fontFamily: fonts.bold },
});
