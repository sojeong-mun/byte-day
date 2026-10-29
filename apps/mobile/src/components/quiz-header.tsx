import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts, spacing } from '../theme';
import { BlockProgress, Icon } from './ui';

// 레슨·복습·진단처럼 끝까지 푸는 흐름의 상단. 닫기와 칸 진행 바만 둔다
export function QuizHeader({
  current,
  total,
  label,
  closeLabel = '닫기',
}: {
  current: number;
  total: number;
  label: string;
  closeLabel?: string;
}) {
  const router = useRouter();
  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={closeLabel}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          style={styles.close}
          hitSlop={4}
        >
          <Icon name="close" size={26} color={colors.ink} />
        </Pressable>
        <View style={styles.progress}>
          <BlockProgress total={total} filled={current} height={8} label={label} />
        </View>
        {total > 0 && <Text style={styles.count}>{`${current} / ${total}`}</Text>}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, paddingLeft: spacing.sm, paddingRight: spacing.md },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  progress: { flex: 1 },
  count: { fontFamily: fonts.semibold, fontSize: 14, color: colors.muted },
});
