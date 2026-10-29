import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { colors, font, fonts, hardShadow, MIN_TOUCH, PRIMARY_HEIGHT, radius, spacing } from '../theme';
import { Mascot } from './mascot';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Icon({ name, size = 20, color = colors.ink }: { name: IconName; size?: number; color?: string }) {
  return <Ionicons name={name} size={size} color={color} accessibilityElementsHidden importantForAccessibility="no" />;
}

export function Screen({
  children,
  scroll = true,
  edges = ['bottom', 'left', 'right'],
  footer,
  footerSurface,
}: {
  children: ReactNode;
  scroll?: boolean;
  edges?: Edge[];
  footer?: ReactNode;
  footerSurface?: boolean;
}) {
  return (
    <SafeAreaView style={styles.screen} edges={edges}>
      {scroll ? (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, styles.fill]}>{children}</View>
      )}
      {footer && <View style={[styles.footer, footerSurface && styles.footerSurface]}>{footer}</View>}
    </SafeAreaView>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost';

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  selected,
  icon,
  accessibilityHint,
}: {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  selected?: boolean;
  icon?: IconName;
  accessibilityHint?: string;
}) {
  const inactive = disabled || loading;
  const textColor = variant === 'primary' ? (disabled ? colors.muted : colors.onPrimary) : colors.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading, selected }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        buttonStyles[variant],
        variant === 'primary' && (disabled ? styles.primaryDisabled : pressed ? styles.primaryPressed : hardShadow),
        variant !== 'primary' && pressed && styles.pressed,
        variant !== 'primary' && disabled && styles.dimmed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <View style={styles.buttonInner}>
          {icon && <Icon name={icon} size={20} color={textColor} />}
          <Text style={[variant === 'primary' ? styles.primaryText : styles.buttonText, { color: textColor }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function Card({ children, hero, style }: { children: ReactNode; hero?: boolean; style?: ViewStyle }) {
  return <View style={[styles.card, hero && [styles.hero, hardShadow], style]}>{children}</View>;
}

export function Title({ children }: { children: ReactNode }) {
  return (
    <Text style={font.display} accessibilityRole="header">
      {children}
    </Text>
  );
}

export function Heading({ children }: { children: ReactNode }) {
  return (
    <Text style={font.title} accessibilityRole="header">
      {children}
    </Text>
  );
}

export function Body({ children }: { children: ReactNode }) {
  return <Text style={font.body}>{children}</Text>;
}

export function Caption({ children }: { children: ReactNode }) {
  return <Text style={font.caption}>{children}</Text>;
}

export function Chip({ children }: { children: ReactNode }) {
  return (
    <View style={styles.chip}>
      <Text style={styles.chipText}>{children}</Text>
    </View>
  );
}

const BADGE_TONES = {
  warning: { backgroundColor: colors.warningSoft, color: colors.warning },
  neutral: { backgroundColor: colors.code, color: colors.muted },
  success: { backgroundColor: colors.successSoft, color: colors.success },
} as const;

export function Badge({ tone, children }: { tone: keyof typeof BADGE_TONES; children: ReactNode }) {
  const { backgroundColor, color } = BADGE_TONES[tone];
  return (
    <View style={[styles.badge, { backgroundColor }]}>
      <Text style={[styles.badgeText, { color }]}>{children}</Text>
    </View>
  );
}

export function ByteBadge({ bytes = 1 }: { bytes?: number }) {
  return (
    <View style={styles.byteBadge}>
      <Text style={styles.byteBadgeText}>{`+${bytes} Byte`}</Text>
    </View>
  );
}

// 지식 용량·레슨 진행·업타임에 같이 쓰는 칸 진행 바
export function BlockProgress({
  total,
  filled,
  height = 10,
  label,
}: {
  total: number;
  filled: number;
  height?: number;
  label?: string;
}) {
  return (
    <View
      style={styles.blocks}
      accessibilityRole={label ? 'progressbar' : undefined}
      accessibilityLabel={label}
      accessibilityValue={label ? { min: 0, max: total, now: filled } : undefined}
      importantForAccessibility={label ? 'yes' : 'no-hide-descendants'}
    >
      {Array.from({ length: total }, (_, i) => (
        <View key={i} style={[styles.block, { height, backgroundColor: i < filled ? colors.primary : colors.primarySoft }]} />
      ))}
    </View>
  );
}

export function Loading({ label = '불러오는 중이에요' }: { label?: string }) {
  return (
    <View style={styles.center} accessibilityRole="progressbar" accessibilityLabel={label}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Caption>{label}</Caption>
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.center} accessibilityRole="alert">
      <Mascot mood="sad" size={96} />
      <Text style={[font.body, styles.centerText]}>{message}</Text>
      {onRetry && <Button label="다시 시도" variant="secondary" onPress={onRetry} />}
    </View>
  );
}

const NOTICE_TONES = {
  success: { backgroundColor: colors.successSoft, color: colors.success, icon: 'checkmark-circle-outline' },
  danger: { backgroundColor: colors.dangerSoft, color: colors.danger, icon: 'bug-outline' },
  warning: { backgroundColor: colors.warningSoft, color: colors.warning, icon: 'warning-outline' },
  info: { backgroundColor: colors.primarySoft, color: colors.primary, icon: 'notifications-outline' },
} as const satisfies Record<string, { backgroundColor: string; color: string; icon: IconName }>;

export function Notice({ tone, children }: { tone: keyof typeof NOTICE_TONES; children: ReactNode }) {
  const palette = NOTICE_TONES[tone];
  return (
    <View style={[styles.notice, { backgroundColor: palette.backgroundColor }]} accessibilityLiveRegion="polite">
      <Icon name={palette.icon} color={palette.color} />
      <Text style={[font.bodyStrong, styles.flex, { color: palette.color }]}>{children}</Text>
    </View>
  );
}

const buttonStyles = StyleSheet.create({
  primary: { backgroundColor: colors.primary, minHeight: PRIMARY_HEIGHT },
  secondary: { backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.primary },
  ghost: { backgroundColor: 'transparent' },
});

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, gap: spacing.lg },
  fill: { flex: 1 },
  flex: { flex: 1 },
  footer: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.xxl, gap: spacing.md },
  footerSurface: { paddingTop: spacing.lg, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
  button: {
    minHeight: MIN_TOUCH,
    borderRadius: radius.md,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonInner: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  primaryText: { fontFamily: fonts.bold, fontSize: 17 },
  buttonText: { fontFamily: fonts.bold, fontSize: 16 },
  primaryPressed: { backgroundColor: colors.primaryPress, transform: [{ translateY: 4 }] },
  primaryDisabled: { backgroundColor: colors.border },
  pressed: { opacity: 0.8 },
  dimmed: { opacity: 0.5 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  hero: { borderWidth: 2, borderColor: colors.ink, padding: spacing.xl, gap: spacing.md },
  chip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  chipText: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18, color: colors.primary },
  badge: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: 6 },
  badgeText: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 18 },
  byteBadge: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: 6, backgroundColor: colors.byteGreen },
  byteBadgeText: { fontFamily: fonts.pixel, fontSize: 16, lineHeight: 20, color: colors.ink },
  blocks: { flexDirection: 'row', gap: 3 },
  block: { flex: 1, borderRadius: 2 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.xxl },
  centerText: { textAlign: 'center' },
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: spacing.md,
  },
});
