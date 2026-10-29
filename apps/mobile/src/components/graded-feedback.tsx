import type { PublicQuestion } from '@byteday/shared';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { describeAnswer } from '../features/quiz/answer';
import { colors, font, fonts, radius, spacing } from '../theme';
import { Mascot } from './mascot';
import { Icon } from './ui';

interface Graded {
  question: PublicQuestion;
  correct: boolean;
  correctAnswer: unknown;
  explanation: string | null;
}

function Headline({ correct, children }: { correct: boolean; children: ReactNode }) {
  const color = correct ? colors.success : colors.danger;
  return (
    <View style={[styles.headline, { backgroundColor: correct ? colors.successSoft : colors.dangerSoft }]}>
      <Icon name={correct ? 'checkmark-circle-outline' : 'bug-outline'} size={24} color={color} />
      <Text style={[styles.headlineText, { color }]} accessibilityRole="header">
        {children}
      </Text>
    </View>
  );
}

function Explanation({ question, correct, correctAnswer, explanation }: Graded) {
  const answerText = describeAnswer(question, correctAnswer);
  if (correct ? !explanation : !answerText && !explanation) return null;
  return (
    <View style={styles.explanation}>
      {!correct && answerText && (
        <Text style={font.body}>
          <Text style={styles.label}>정답 </Text>
          {answerText}
        </Text>
      )}
      {explanation && (
        <>
          <Text style={styles.label}>해설</Text>
          <Text style={font.body}>{explanation}</Text>
        </>
      )}
    </View>
  );
}

// 결과 목록 안에서 문제별로 보여 주는 채점 결과
export function GradedFeedback({
  wrongTitle = '버그 발견! 디버그 노트에 담아둘게요',
  ...graded
}: Graded & { wrongTitle?: string }) {
  return (
    <View style={styles.inline} accessibilityLiveRegion="polite">
      <Headline correct={graded.correct}>{graded.correct ? '정확해요!' : wrongTitle}</Headline>
      <Explanation {...graded} />
    </View>
  );
}

// 한 문제를 채점한 직후 화면 아래에서 올라오는 결과 시트
export function FeedbackSheet({
  title,
  extra,
  action,
  ...graded
}: Graded & { title: string; extra?: ReactNode; action: ReactNode }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <View style={[StyleSheet.absoluteFill, styles.scrim]} importantForAccessibility="no" />
      <View style={styles.sheet} accessibilityViewIsModal accessibilityLiveRegion="polite">
        <Mascot mood={graded.correct ? 'happy' : 'sad'} size={96} style={styles.sheetMascot} />
        <Headline correct={graded.correct}>{title}</Headline>
        {extra}
        <Explanation {...graded} />
        {action}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  inline: { gap: spacing.sm },
  headline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: spacing.md,
  },
  headlineText: { flex: 1, fontFamily: fonts.bold, fontSize: 18, lineHeight: 26 },
  explanation: { gap: 6 },
  label: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 22, color: colors.ink },
  scrim: { backgroundColor: colors.scrim },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    gap: 14,
    paddingHorizontal: spacing.xl,
    paddingTop: 36,
    paddingBottom: spacing.xxxl,
    backgroundColor: colors.surface,
    borderTopWidth: 2,
    borderColor: colors.ink,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
  },
  sheetMascot: { position: 'absolute', top: -66, left: spacing.xl },
});
